"""Blender 5.1 authoring scene. Units are metres, local -Y points aft."""
import bpy as b
from math import pi,cos,sin
from pathlib import Path
from mathutils import Vector
out=Path(__file__).resolve().parents[1]/'assets'/'fleet'
b.ops.wm.read_factory_settings(use_empty=True)
b.context.preferences.filepaths.save_version=0
def mat(name,color,metal=0.1,rough=.38):
    m=b.data.materials.new(name)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=tuple((int(color[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=rough
    return m
black=mat('Rubber','17191c',0,.69)
steel=mat('Steel','adb2b4',.78,.22)
glass=mat('Glass','344858',.46,.14)
lamp=mat('Head','e7dfcc',.25,.19)
tail=mat('Stop','ac1609')
amber=mat('Indicator','f7901b')
scarlet=mat('Raid','c32519')
canvas=mat('Canvas','595434',0,.87)
hide=mat('Leather','90532c',0,.66)
def v(x,y,z):return (x,-z,y)
def mesh(m,pts,faces,r=0):
    geo=b.data.meshes.new(m.name)
    geo.from_pydata([v(*p) for p in pts],[],faces)
    obj=b.data.objects.new(m.name,geo)
    group.objects.link(obj)
    geo.materials.append(m)
    if r:
        bevel=obj.modifiers.new('Rolled edge','BEVEL')
        bevel.width=r
        bevel.segments=4
        bevel.harden_normals=True
        obj.modifiers.new('Panel normals','WEIGHTED_NORMAL')
    return obj
def skin(m,x,d,outline,r=0):
    n=len(outline)
    return mesh(m,[(a,y,z) for a in (x-d/2,x+d/2) for z,y in outline],
        [list(range(n)),list(reversed(range(n,2*n)))]+[(j,j+n,(j+1)%n+n,(j+1)%n) for j in range(n)],r)
def panel(m,x,y,z,w,h,d,r=.013):
    return skin(m,x,w,[(z-d/2,y-h/2),(z+d/2,y-h/2),(z+d/2,y+h/2),(z-d/2,y+h/2)],min(r,w*.42,h*.42,d*.42))
def lens(m,x,y,z,r,depth):
    n=32
    mesh(m,[(x+r*cos(i*2*pi/n),y+r*sin(i*2*pi/n),a) for a in (z-depth/2,z+depth/2) for i in range(n)],
        [list(reversed(range(n))),list(range(n,2*n))]+[(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)],.007)
def badge(m,x,y,z,s):
    for i,bits in enumerate(['111100111001111','111101101101111','010110010010111']):
        for j,t in enumerate(bits):
            if t=='1':panel(m,x,y+(2-j//3)*.059,z-s*((i-1)*4+j%3-1)*.059,.008,.06,.06,0)
for name,w,l,a,color in [('briar',.85,1.83,1.11,'505936'),('atlas',.93,2.30,1.43,'efdbaf'),('tempest',1.18,2.78,1.725,'efe6d8')]:
    group=b.data.collections.new(name)
    b.context.scene.collection.children.link(group)
    paint=mat(name+'Paint',color,.28,.28)
    truck=name=='tempest'
    short=name=='briar'
    belt,top,nose,end,r,cy=(1.04,2.17,-2.44,-.64,.79,-.51) if truck else (.61,1.31,-.83,l-.18,.55 if short else .59,-.30)
    f=-l+.11
    back=l-.107
    bottom=.015 if truck else -.09
    outline=[(f,bottom)]
    for axle in [-a,a]:
        for j in range(35):
            ang=pi*j/34
            outline.append((axle-r*cos(ang),max(bottom,cy+r*sin(ang))))
    outline.extend([(back,bottom),(back,belt-.026),(nose,belt),(f,belt-.043)])
    skin(paint,0,2*w-.095,outline,.035)
    # Shoulder rolls and narrow rain gutters soften the silhouette.
    panel(paint,0,belt-.075,0,2*w-.068,.126,2*l-.224,.056)
    for side in [-1,1]:
        panel(steel,side*(w-.031),belt-.125,0,.012,.017,2*l-.38)
        panel(black,side*(w-.094),belt+.012,(nose+end)/2,.044,.031,end-nose)
        panel(black,side*(w-.03),.296,nose+.059,.012,.461,.014)
        for y in [.183,.445]:panel(paint,side*(w-.022),y,nose+.056,.031,.045,.068)
        if not truck:
            panel(amber,side*(w-.027),.393,f+.226,.026,.049,.111)
            panel(steel,side*(w-.036),.034,0,.042,.028,2*(a-r))
        else:
            for z in [-.524,.722,2.501]:
                panel(steel,side*(w-.039),1.518,z,.019,.956,.016)
            for z in [-.411,2.406]:
                panel(black,side*(w-.031),1.197,z,.015,.057,.111)
            panel(scarlet,side*.628,.013,f-.058,.069,.151,.067)
    panel(paint,0,belt-.017,(f+nose)/2,w*1.79,.086,nose-f+.05,.04)
    roof=nose+.31
    skin(glass,0,2*w-.246,[(nose,belt-.01),(end,belt-.01),(end-.075,top-.05),(roof,top-.05)],.056)
    cap=black if short else paint
    panel(cap,0,top-.025,(roof+end)/2,2*w-.154,.128,end-roof+.08,.062)
    panel(steel,0,top-.079,(roof+end)/2,2*w-.145,.021,end-roof+.086)
    if truck:
        panel(paint,0,1.535,1.035,2*w-.091,1.116,3.245,.091)
        panel(black,0,top+.044,roof+.09,1.82,.143,.16)
        for j in range(-3,4):panel(lamp,j*.247,top+.05,roof,.203,.094,.035)
        for y in (.344,.73):panel(black,0,y,f-.147,2.12,.052,.054)
    if name=='atlas':
        for z in (.21,.65,1.08,1.46):panel(black,0,top+.065,z,1.38,.038,.046)
        for j in range(3):
            x=(j-1)*.416
            panel(hide if j==2 else canvas,x,top+.219,.82,.407,.294,1.12,.072)
            for z in (.494,1.14):panel(black,x,top+.221,z,.412,.304,.045)
    for s in (-1,1):
        x=s*(w-.107)
        skin(paint,x,.095,[(nose-.031,belt),(nose+.079,belt),(roof+.085,top-.06),(roof-.034,top-.06)],.022)
        skin(cap,x,.107,[(end-.134,belt),(end+.021,belt),(end-.046,top-.055),(end-.206,top-.055)],.018)
        for z in ([-.803] if truck else [.399] if short else [.174,1.069]):
            panel(paint,x,(belt+top)/2,z,.073,top-belt,.095)
            panel(black,s*(w-.046),.313,z,.009,.553,.012)
            panel(steel,s*(w-.023),belt-.136,z-.156,.066,.043,.18)
        panel(steel,s*(w-.009),belt+.104,nose+.199,.238,.033,.032)
        panel(black if truck else steel,s*(w+.086),belt+.178,nose+.209,.151,.244 if truck else .155,.071,.034)
        panel(glass,s*(w+.086),belt+.178,nose+.247,.131,.125,.014)
        for axle in (-a,a):
            arc=[(axle-(r+d)*cos(pi*j/30),max(bottom,cy+(r+d)*sin(pi*j/30))+d*.36) for d in (0,.047) for j in (range(31) if d==0 else reversed(range(31)))]
            skin(black if truck else paint,s*(w-.042),.104,arc,.009)
        panel(steel,s*(w-.047),bottom+.013,0,.064,.047,(a-r)*2)
        if short:
            panel(black,x,.938,1.036,.082,.103,1.135)
            panel(black,x,.816,1.036,.086,.416,1.135)
            panel(glass,s*(w-.057),.951,1.024,.021,.432,.963)
        if name=='atlas':
            panel(black,s*.653,top+.16,.83,.041,.045,1.29)
            for z in (.22,1.43):panel(black,s*.653,top+.092,z,.039,.17,.04)
        if truck:
            q=s*(w-.042)
            skin(scarlet,q,.011,[(-.51,1.016),(.01,1.016),(1.02,2.013),(.63,2.013)])
            skin(scarlet,q,.011,[(1.152,1.018),(2.57,1.018),(2.57,2.013),(2.354,2.013)])
            skin(scarlet,q,.012,[(-1.678,.31),(-.715,.31),(-.715,1.02),(-1.12,1.02)])
            badge(black,s*(w-.026),1.463,1.048,s)
            panel(black,q,.494,.086,.029,.469,1.109)
            for j in range(7):panel(steel,s*(w-.021),.312+j*.058,.086,.017,.018,1.04)
            panel(scarlet,s*.895,1.532,back,.36,.96,.028)
            for dx in (.649,1.024):panel(black,s*dx,.464,f-.147,.055,.636,.055)
            panel(lamp,s*.838,.552,f-.047,.274,.244,.068)
            panel(amber,s*1.027,.556,f-.045,.087,.238,.049)
        else:
            for m,rad,d in [(black,.151,.026),(steel,.134,.048),(lamp,.111,.063)]:lens(m,s*(w-.253),.327,f-d,rad,.043)
            panel(amber,s*(w-.24),.141,f-.037,.162,.057,.036)
        panel(black,s*(w-.157),.353,back,.159,.405,.062)
        for j,m in enumerate([tail,lamp,tail,amber]):panel(m,s*(w-.157),.21+j*.094,back+.041,.13,.078,.026)
    for z in (f,back):panel(steel,0,.047 if not truck else .14,z,2*w+.016,.129,.215,.043)
    panel(black,0,.553 if truck else .332,f-.012,1.36 if truck else 2*w-.81,.56 if truck else .337,.076)
    for j in range(-3,4):
        if short:panel(paint,j*.121,.332,f-.058,.048,.353,.029)
        else:panel(steel,0,(.553 if truck else .332)+j*(.079 if truck else .047),f-.058,1.33 if truck else 2*w-.83,.018,.022)
    panel(black,0,.105,f-.119,.394,.116,.022)
    panel(steel,0,1.194 if truck else .494,back+.043,.292,.245,.205)
    if truck:
        panel(steel,0,.198,f-.081,1.45,.146,.11)
        for j in range(-4,5):panel(black,.14*j,.203,f-.142,.095,.068,.016)
    else:
        panel(black,0,belt+.025,end-.003,1.48,.032,.045)
        for side in [-1,1]:panel(steel,side*.516,.106,back+.078,.084,.214,.086)
    b.ops.object.select_all(action='DESELECT')
    for obj in group.objects:obj.select_set(True)
    b.context.view_layer.objects.active=group.objects[0]
    b.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),use_selection=True,export_apply=True,export_format='GLB')
    for obj in group.objects:obj.location.x+=dict(briar=-3,atlas=0,tempest=3)[name]
b.ops.wm.save_as_mainfile(filepath=str(out/'Garage.blend'),compress=True)
