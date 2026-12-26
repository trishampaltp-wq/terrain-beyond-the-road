import bpy, bmesh, sys, pathlib, math
from mathutils import Vector
# Profile measurements in the 480 x 340 orthographic fit sheet (240 px/m).
# Front/rear axle, hub row, tyre radius, half width and wheel centre.
models = {
"pickup": ("1980s-square-body-pickup",89,361,219,37,.408,.325),
"summit": ("blue-suv",102,375,226,45,.40,.33),
"classic": ("short-wheelbase-4x4",97,361,257,54,.46,.37),
"monster": ("blue-monster-truck",85,395,246,71,.60,.44)}
src=pathlib.Path(sys.argv[-1])
out=pathlib.Path("assets/fleet")
out.mkdir(parents=True,exist_ok=True)
for name,(slug,f,r,h,rad,width,centre) in models.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(src/(slug+".glb")))
    body=bpy.context.selected_objects[0]
    body.name="Body"
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    print(name,body.dimensions[:])
    # Remove fused wheels before attaching the shared tread mesh.
    obj=body
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    delete=[]
    for face in bm.faces:
        x,y,z=face.calc_center_median()
        u,v=240+240*y,170-240*z
        d=math.hypot(min(abs(u-f),abs(u-r)),v-h)
        hit=d<rad*1.045 and abs(x)>centre*.61
        keep=not hit and v<h+rad*.18
        if name in ["monster","classic"] and v>h-rad*.82: keep=False
        if name=="pickup" and v>h+1: keep=False
        if not keep: delete.append(face)
    bmesh.ops.delete(bm,geom=delete,context='FACES')
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    for v in bm.verts:
        x,y,z=v.co
        v.co=Vector((x/width,(240*y+240-(f+r)/2)*2/(r-f),(240*z+h-170)/rad))
    bm.normal_update()
    bm.to_mesh(obj.data)
    bm.free()
    print(obj.name,len(obj.data.polygons))
    bpy.ops.export_scene.gltf(filepath=str(out/(name+".glb")),export_format='GLB',export_yup=True)
