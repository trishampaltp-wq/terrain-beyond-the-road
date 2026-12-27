"""Trail Classic, metres, right/up/aft. Run in Blender from the repository root."""
import bpy, bmesh, os
from math import sin,cos,pi,tau
from collections import defaultdict
bpy.ops.wm.read_factory_settings(use_empty=True)
parts=defaultdict(lambda:([],[]))
def shell(m,rings,b=0,closed=False):
    v,f=parts[m,b]
    n=len(rings[0])
    rows=[]
    for ring in rings:
        rows.append(list(range(len(v),len(v)+n)))
        v.extend((x,-z,y) for x,y,z in ring)
    if closed: rows.append(rows[0])
    else: f.extend([rows[0][::-1],rows[-1]])
    for a,c in zip(rows,rows[1:]):
        for i in range(n): f.append([a[i-1],a[i],c[i],c[i-1]])
def panel(m,x,y,z,w,h,d,b=.006):
    shell(m,[[(x+i*w/2,y+j*h/2,z+k*d/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]] for k in [-1,1]],b)
def side(m,x,t,p,b=.006):
    shell(m,[[(x+s*t/2,y,z) for z,y in p] for s in [-1,1]],b)
def roundel(m,x,y,z,r,d,b=.003,n=24,lateral=False):
    shell(m,[[(x+a if lateral else x+r*cos(t),y+r*sin(t),z+r*cos(t) if lateral else z+a) for t in (tau*i/n for i in range(n))] for a in [-d/2,d/2]],b)
def crown(m,stations,b):
    # Rounded shoulders and a shallow camber across the centre of each panel.
    section=[(-1,0),(1,0)]
    for i in range(33):
        t=i*pi/32
        u=cos(t)
        section.append((u,.19+.81*max(0,sin(t))**.54))
    shell(m,[[(w*u,y+h*v,z) for u,v in section] for z,w,y,h in stations],b)
paint='Enamel'
seal='Seal'
steel='Alloy'
trim='Trim'
glass='Glass'
# Inner tub, waist and separate clamshell hood.
panel(trim,0,.01,.08,1.16,.16,3.4,.045)
panel(trim,0,.26,-1.23,1.16,.59,1.17,.06)
crown(paint,[(-1.853,.552,.532,.053),(-1.823,.608,.532,.10),(-1.74,.647,.532,.134),(-1.48,.672,.532,.157),(-1.148,.69,.532,.166),(-.85,.694,.532,.152),(-.75,.69,.532,.135)],.019)
crown('Ivory',[(-.575,.764,1.253,.056),(-.553,.809,1.253,.096),(-.49,.838,1.253,.125),(-.316,.846,1.253,.144),(.612,.854,1.253,.151),(1.55,.847,1.253,.143),(1.72,.84,1.253,.13),(1.797,.819,1.253,.104),(1.83,.772,1.253,.052)],.024)
panel(seal,0,1.26,.626,1.68,.036,2.36,.017)
for i in range(-2,3):panel('Ivory',i*.233,1.398,.649,.052,.021,1.95,.01)
# Windscreen with bonded perimeter
for m,x,width,y,z,h,t in [(glass,0,1.55,.969,-.65,.602,.009),(seal,0,1.62,.691,-.782,.048,.054),(seal,0,1.62,1.245,-.512,.044,.044)]:
    side(m,x,width,[(z+a*t/2+b*h*.225,y+b*h*.45) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]],.005)
panel(paint,0,.603,-.781,1.695,.153,.116,.022)
panel(paint,0,.264,1.752,1.71,.786,.154,.072)
panel(glass,0,.948,1.767,1.53,.617,.01,.004)
panel(seal,0,.651,1.765,1.56,.047,.064)
panel(paint,0,.248,1.823,1.26,.76,.04,.018)
for s in [-1,1]:
    x=.826*s
    # Continuous scalloped outer sheet.
    outline=[(-1.817,-.106)]
    for z in [-1.18,1.18]:
        arc=[(z-.51*cos(i*pi/48),-.16+.504*sin(i*pi/48)) for i in range(49)]
        outline+=arc
        flare=arc+[(z+.574*cos(i*pi/48),-.16+.576*sin(i*pi/48)) for i in range(49)]
        # Rolled return lip follows the arch instead of an extruded flat face.
        lip=[(.808,.51),(.969,.51),(.984,.514),(.994,.528),(.993,.543),(.984,.556),(.965,.568),(.911,.581),(.85,.586),(.808,.582)]
        shell(trim,[[(s*a,-.16+r*sin(t),z-r*cos(t)) for a,r in lip] for t in (i*pi/48 for i in range(49))])
        side(seal,s*.729,.198,flare,.009)
        for u,v in flare[4:48:8]:roundel('Fastener',s*.994,v+(v+.16)*.065,z+(u-z)*1.065,.01,.007,.001,8,True)
        panel(seal,s*.835,-.238,z+.535,.294,.318,.032,.01)
    outline+=[(1.774,-.106),(1.774,.638),(-.807,.638),(-.865,.551),(-1.79,.529)]
    side(paint,s*.779,.179,outline,.021)
    panel(paint,s*.831,.469,-.025,.106,.093,3.49,.025)
    panel(trim,s*.824,-.117,.01,.15,.109,1.225,.025)
    panel(steel,s*.883,-.153,.01,.169,.043,1.193,.019)
    for z in [-.612,.576]:
        panel(seal,s*.874,.263,z,.024,.687,.011,.001)
        for y in [.132,.488]:
            panel('Hardware',s*.896,y,z,.038,.051,.097,.008)
            for dz in [-.029,.029]:roundel('Fastener',s*.918,y,z+dz,.008,.008,.001,8,True)
    panel(trim,s*.887,.548,.426,.043,.053,.168,.014)
    panel(steel,s*.912,.553,.423,.018,.018,.139,.008)
    # Pillars and window apertures
    side(paint,x,.083,[(-.839,.61),(-.533,1.27),(-.431,1.27),(-.737,.61)],.018)
    side(seal,x,.083,[(-.744,.629),(-.462,1.253),(-.418,1.253),(-.7,.629)])
    side(glass,x,.009,[(-.718,.638),(-.43,1.26),(1.706,1.26),(1.706,.638)],.003)
    for z,t,m in [(-.361,.024,seal),(.576,.117,trim),(1.696,.182,paint),(1.595,.04,seal)]:
        panel(m,x,.955,z,.089,.636,t,.012)
    panel(seal,x,.654,.472,.102,.039,2.455)
    panel(trim,x,1.24,.603,.074,.036,2.187)
    panel(trim,s*.942,.774,-.564,.279,.055,.071,.019)
    panel(trim,s*1.04,.861,-.56,.181,.258,.105,.046)
    panel('Mirror',s*1.04,.861,-.506,.149,.222,.019,.009)
    for y in [.721,.765]:panel('Hardware',s*.378,y,-.806+(y-.721)*.5,.567,.014,.018,.005)
    panel('Hardware',s*.476,.743,-.807,.018,.103,.024)
    panel(trim,s*.68,1.435,.639,.042,.047,2.057,.019)
    for z in [-.224,.608,1.489]:
        panel(trim,s*.68,1.397,z,.078,.093,.122,.012)
        panel('Hardware',0,1.466,z,1.441,.036,.067,.012)
    panel(trim,s*.413,-.096,0,.115,.143,3.724,.02)
    panel('Hardware',s*.559,-.121,.512,.092,.094,2.73,.038)
    panel(steel,s*.559,-.144,1.426,.156,.148,.521,.062)
    roundel(seal,s*.559,-.143,1.88,.041,.094)
    # Recessed projector and stacked rear lenses
    panel(paint,s*.691,.299,-1.794,.348,.484,.11,.05)
    panel(trim,s*.682,.321,-1.836,.316,.367,.052,.022)
    for m,r,z in [(seal,.135,-1.86),(steel,.12,-1.876),(trim,.106,-1.887),('Beam',.087,-1.904),('Lens',.096,-1.918)]:
        roundel(m,s*.682,.361,z,r,.018,.006,40)
    for j in range(-3,4):panel('Fastener',s*.682,.361+j*.018,-1.916,.14-abs(j)*.012,.002,.003,.0006)
    flasher='Right' if s>0 else 'Left'
    panel(flasher,s*.679,.187,-1.872,.184,.04,.022,.008)
    panel(flasher,s*.878,.443,-.905,.021,.042,.099,.01)
    panel(trim,s*.749,.34,1.817,.176,.531,.07,.026)
    for j,m in enumerate(['Reverse','Stop',flasher]):
        roundel(seal,s*.749,.181+j*.156,1.865,.074,.05)
        roundel(m,s*.749,.181+j*.156,1.892,.061,.031,.012)
        roundel('Lens',s*.749,.181+j*.156,1.91,.048,.012)
# Clamped expedition cases on the rack.
for sideX in [-.376,.376]:
    panel('Hardware',sideX,1.579,.833,.66,.204,1.163,.051)
    panel(trim,sideX,1.674,.833,.673,.075,1.18,.029)
    for dx in [-.211,0,.211]:panel(trim,sideX+dx,1.713,.833,.055,.027,1.051,.012)
    for dx in [-.18,.18]:
        panel(seal,sideX+dx,1.615,1.419,.065,.116,.02)
        panel(steel,sideX+dx,1.616,1.433,.043,.055,.014)
for s in [-1,1]:
    panel(trim,0,-.011,s*1.823,1.834,.184,.219,.079)
    panel(steel,0,-.081,s*1.913,.842,.092,.056,.017)
    for x in [-.559,.559]:panel(seal,x,-.009,s*1.899,.132,.217,.141,.027)
panel(seal,0,.303,-1.831,1.052,.456,.105,.032)
for i in range(9):panel('Hardware',0,.124+.044*i,-1.893,.973,.017,.035,.006)
for i in range(-15,16):panel(trim,i*.031,.305,-1.884,.011,.397,.014,.003)
panel(trim,0,.324,-1.917,.39,.104,.027,.013)
panel('Stop',0,1.16,1.831,.343,.039,.056,.014)
side(steel,0,.798,[(-1.91,-.09),(-1.9,-.052),(-1.414,-.165),(-1.434,-.2)])
for i in range(-3,4):panel(trim,i*.085,-.097,-1.942,.038,.035,.007,.003)
# Wheel in hub space, local +X points outboard
def lathe(m,profile,n=80):
    shell(m,[[(x,r*cos(t),r*sin(t)) for x,r in profile] for t in [tau*i/n for i in range(n)]],0,True)
lathe('Tyre',[(-.107,.211),(-.131,.26),(-.136,.31),(-.122,.365),(-.108,.388),(.108,.388),(.122,.365),(.136,.31),(.131,.26),(.107,.211)])
for r in [.254,.268,.337,.35]:
    lathe('Tyre',[(.13,r-.004),(.137,r),(.13,r+.004)])
lathe('Rim',[(-.119,.196),(-.119,.222),(.122,.222),(.129,.218),(.126,.209),(.071,.199),(.063,.19)])
lathe('Rotor',[(-.048,.062),(-.048,.167),(-.024,.167),(-.024,.062)])
for i in range(44):
    t=i*tau/44
    for j in range(4):
        x=(j-1.5)*.062
        a=t+.032*(j%2)
        shell('Tread',[[(x+u*.029,r*cos(a+v*.053+u*.026*(-1)**i),r*sin(a+v*.053+u*.026*(-1)**i)) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]] for r in [.365,.405 if j in (1,2) else .398]],.003)
roundel('Rim',.057,0,0,.097,.071,.009,36,True)
roundel('Hub',.105,0,0,.056,.054,.006,24,True)
for i in range(8):
    t=tau*i/8
    shell('Rim',[[(x,r*cos(t+u*a),r*sin(t+u*a)) for u,r,a in [(-1,.082,.321),(1,.082,.321),(1,.205,.157),(-1,.205,.157)]] for x in [.041,.087]],.009)
    roundel('Stud',.11,.075*cos(t),.075*sin(t),.013,.031,.002,6,True)
    roundel('Stud',.13,.214*cos(t),.214*sin(t),.006,.007,.001,6,True)
# Bevel in batches, weld normals on curved surfaces, bake projected microtexture UVs.
objects=defaultdict(list)
for (name,b),(v,f) in parts.items():
    me=bpy.data.meshes.new(name)
    me.from_pydata(v,[],f)
    bm=bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if b:
        edges=[e for e in bm.edges if e.calc_face_angle(0)>.44]
        bmesh.ops.bevel(bm,geom=edges,offset=b,segments=5 if b>=.017 else 2,affect='EDGES',clamp_overlap=True)
    for e in bm.edges:e.smooth=e.calc_face_angle(0)<.98
    for f in bm.faces:f.smooth=True
    uv=bm.loops.layers.uv.new()
    for f in bm.faces:
        a=max(range(3),key=lambda i:abs(f.normal[i]))
        for l in f.loops:l[uv].uv=(l.vert.co[(a+1)%3]*7,l.vert.co[(a+2)%3]*7)
    bm.to_mesh(me)
    bm.free()
    obj=bpy.data.objects.new(name,me)
    bpy.context.collection.objects.link(obj)
    objects[name].append(obj)
for name,group in objects.items():
    bpy.ops.object.select_all(action='DESELECT')
    for obj in group:obj.select_set(True)
    bpy.context.view_layer.objects.active=group[0]
    if len(group)>1:bpy.ops.object.join()
    obj=group[0]
    obj.name=name
    obj.modifiers.new('Panel normals','WEIGHTED_NORMAL').keep_sharp=True
bpy.ops.export_scene.gltf(filepath=os.path.abspath('assets/fleet/trail.glb'),export_apply=True,export_yup=True)
