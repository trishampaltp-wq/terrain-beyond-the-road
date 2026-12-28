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
def v(x,y,z):
    # Continuous tumblehome, rolled corners and a slightly crowned roof.
    if not truck:
        t=max(0,min(1,(y-belt)/(top-belt)))
        crown=(min(1,abs(x)/w))**4
        x*=1-.083*t-.038*t**6+.017*sin(pi*max(0,min(1,y/belt)))
        y-=crown*(.024+.026*t)
        z-=max(0,(abs(z)-l+.39)/.39)**2*crown*.079*(1 if z>0 else -1)
    return (x,-z,y)
def rounded(z0,z1,y0,y1,r,lean=0):
    points=[]
    for i,(z,y) in enumerate([(z1-r,y0+r),(z1-r,y1-r),(z0+r,y1-r),(z0+r,y0+r)]):
        for j in range(7):
            a=(i-1+j/6)*pi/2
            h=y+r*sin(a)
            points.append((z+r*cos(a)+lean*(h-y0)/(y1-y0),h))
    return points
def aperture(m,side,z0,z1,lo,hi,edge,lean=0):
    # Four nested outlines form an actual open window with a recessed gasket.
    x=side*(w-.097)
    def loop(d):
        return rounded(z0+d,z1-d,lo+d,hi-d,max(.044,.106-d*.5),lean)
    for mat,l,r,depth in [(m,0,edge,0),(black,edge,edge+.023,.003),(steel,edge+.023,edge+.029,.002)]:
        outer,inner=loop(l),loop(r)
        n=len(inner)
        vertices=[(x+side*offset,y,z) for points,offset in [(outer,depth),(inner,depth+.002),(inner,-.04),(outer,-.04)] for z,y in points]
        faces=[]
        for k in range(4):
            for j in range(n):
                a=k*n+j; d=k*n+(j+1)%n
                faces.append((a,d,(d+n)%(4*n),(a+n)%(4*n)))
        mesh(mat,vertices,faces,.002)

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
    belt,top,nose,end,r,cy=(1.04,2.17,-2.10,-.64,.79,-.51) if truck else (.61,1.253,-.83,l-.18,.55 if short else .59,-.30)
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
    roof=nose+(.41 if truck else .263)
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
        for j in range(7):panel(black,0,top+.084,.22+.201*j,1.35,.033,.04)
        for z in (.209,1.447):panel(black,0,top+.226,z,1.36,.035,.032)
        for j in range(3):
            x=(j-1)*.391
            h=[.22,.32,.267][j]
            panel(hide if j==2 else canvas,x,top+.102+h/2,.81,.383,h,1.024,.084)
            for z in (.495,1.13):
                panel(black,x,top+.103+h/2,z,.393,h+.015,.039)
                panel(steel,x,top+.119+h,z,.081,.01,.047)
            panel(hide,x,top+.144,.81,.388,.013,1.03)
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
            aperture(black,s,.438,end-.05,belt,top-.055,.092,-.058)
            aperture(paint,s,nose+.269,.385,belt,top-.065,.036)
        elif not truck:
            aperture(paint,s,nose+.256,.175,belt,top-.062,.029)
            aperture(paint,s,.173,1.071,belt,top-.062,.038)
            aperture(paint,s,1.076,end-.042,belt,top-.062,.048,-.055)
            for h in (.11,.225):panel(black,s*.657,top+h,.827,.037,.036,1.27)
            for z in (.208,.62,1.034,1.45):panel(black,s*.657,top+.122,z,.034,.225,.035)
        else:
            aperture(paint,s,nose+.371,end-.045,belt,top-.066,.045)
        if not truck:
            # inset door reveals, external hinges, fuel filler and rain channel
            for z in ([.396] if short else [.167,1.056]):
                panel(black,s*(w-.045),.26,z,.014,.578,.012)
                panel(black,s*(w-.033),.462,z-.159,.024,.058,.192)
                panel(steel,s*(w-.011),.475,z-.159,.034,.033,.151)
            panel(black,s*(w-.043),.048,.042,.02,.012,2*(a-r))
            panel(black,s*(w-.049),belt-.014,0,.019,.012,2*l-.51)
            panel(steel,s*(w-.097),top-.084,(roof+end)/2,.034,.019,end-roof)
            if s==1:skin(black,s*(w-.043),.022,rounded(back-.28,back-.127,.363,.486,.034),.008)
        if truck:
            q=s*(w-.042)
            skin(scarlet,q,.011,[(-.51,1.016),(.01,1.016),(1.02,2.013),(.63,2.013)])
            skin(scarlet,q,.011,[(1.152,1.018),(2.57,1.018),(2.57,2.013),(2.354,2.013)])
            skin(scarlet,q,.012,[(-1.678,.31),(-.715,.31),(-.715,1.02),(-1.12,1.02)])
            badge(black,s*(w-.026),1.463,1.048,s)
            skin(scarlet,q,.017,[(.73,.19),(2.48,.19),(2.56,1.017),(1.405,1.017)])
            for y in [.358,.773]:panel(steel,q,.01+y,-1.898,.041,.086,.048)
            for j in range(4):panel(black,q,.284+j*.052,-1.01,.047,.021,.35)
            panel(black,q,.165,-.892,.105,.061,.482)
            panel(steel,q,.139,-.892,.131,.032,.493)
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
    # Split windshield seal, wiper arms and pressed hood highlights.
    for s in [-1,1]:
        panel(black,s*.349,belt+.041,nose+.008,.609,.018,.032)
        panel(steel,s*.348,belt+.058,nose+.009,.385,.009,.019)
        panel(paint,s*w*.675,belt+.012,(f+nose)/2,.084,.046,nose-f-.11,.021)
        if not truck:
            panel(black,s*(w-.263),.329,f-.008,.351,.354,.043,.02)
            for j in range(-3,4):
                hh=.18-.008*j*j
                panel(steel,s*(w-.253)+j*.024,.327,f-.085,.004,hh,.003,0)
        else:
            lens(black,s*.822,.545,f-.08,.131,.047)
            lens(steel,s*.822,.545,f-.11,.117,.028)
            lens(lamp,s*.822,.545,f-.13,.094,.021)
    b.ops.object.select_all(action='DESELECT')
    for obj in group.objects:obj.select_set(True)
    b.context.view_layer.objects.active=group.objects[0]
    b.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),use_selection=True,export_apply=True,export_format='GLB')
    for obj in group.objects:obj.location.x+=dict(briar=-3,atlas=0,tempest=3)[name]
b.ops.wm.save_as_mainfile(filepath=str(out/'Garage.blend'),compress=True)
