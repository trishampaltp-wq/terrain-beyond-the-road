import bpy,sys,pathlib
w=pathlib.Path(sys.argv[-1])
for name,budget in [('norway-spruce-tree',6500),('fir-tree',3300),('mossy-boulder',1300),('fern-bush',1550)]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(w/(name+'.glb')))
    o=bpy.context.selected_objects[0]
    mod=o.modifiers.new("lod","DECIMATE")
    mod.ratio=min(1,budget/len(o.data.polygons))
    for img in bpy.data.images:
        if img.size[0]>512:
            img.scale(512,512)
            img.pack()
    bpy.ops.export_scene.gltf(filepath=str(w/(name+'-lod.glb')),export_apply=True,export_image_format='JPEG',export_image_quality=83)
