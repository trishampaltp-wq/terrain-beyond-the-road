"""Bake modular anti-slip steps into two 256px maps with Blender 5.1 Cycles."""
import bpy as b
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'assets'/'fleet'
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=4
scene.render.bake.use_selected_to_active=True
scene.render.bake.cage_extrusion=.045
scene.render.bake.margin=4
b.ops.mesh.primitive_plane_add(size=1)
lo=b.context.object
mat=b.data.materials.new('Step')
mat.use_nodes=True
lo.data.materials.append(mat)
node=mat.node_tree.nodes.new('ShaderNodeTexImage')
mat.node_tree.nodes.active=node
b.ops.mesh.primitive_cube_add(size=1,location=(0,0,-.014))
base=b.context.object
base.dimensions=(1.12,1.12,.03)
for i in range(6):
    for j in range(5):
        b.ops.mesh.primitive_cube_add(size=1,location=((i-2.5)/6,(j-2)/5,.008))
        o=b.context.object
        o.dimensions=(.158,.046,.024)
        o.rotation_euler.z=.76 if (i+j)%2 else -.76
        b.ops.object.transform_apply(location=False,rotation=False,scale=True)
        bevel=o.modifiers.new('Rolled tread','BEVEL')
        bevel.width=.009
        bevel.segments=3
        sub=o.modifiers.new('Form','SUBSURF')
        sub.levels=sub.render_levels=1
        for p in o.data.polygons:p.use_smooth=True
b.ops.object.select_all(action='SELECT')
b.context.view_layer.objects.active=lo
for mode in ['NORMAL','AO']:
    im=b.data.images.new(mode,width=256,height=256,alpha=False)
    im.colorspace_settings.name='Non-Color'
    node.image=im
    b.ops.object.bake(type=mode)
    im.filepath_raw=str(out/('step-'+mode+'.png'))
    im.file_format='PNG'
    im.save()
