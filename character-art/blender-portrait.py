"""Independent close geometry/texture inspection in Cycles, not a gameplay screenshot."""
import bpy,sys,math
from mathutils import Vector
from pathlib import Path
src,out=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(Path(src).resolve()));s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=16;s.cycles.use_denoising=False;s.world=bpy.data.worlds.new('Wardrobe grey');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.27,.30,.34,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.45
s.view_settings.view_transform='Standard';s.render.resolution_percentage=100;s.render.resolution_x=560;s.render.resolution_y=520;s.render.image_settings.file_format='PNG';s.render.film_transparent=False
arm=next(o for o in s.objects if o.type=='ARMATURE');arm.animation_data_create()
for o in bpy.data.objects:
 if not o.animation_data:continue
 for track in o.animation_data.nla_tracks:track.mute=True
for o in bpy.data.objects:
 a=bpy.data.actions.get('Jade_'+o.name)
 if a and a.id_root=='OBJECT':
  o.animation_data_create();o.animation_data.action=a
s.frame_set(24);bpy.context.view_layer.update()
def pt(n):
 p=arm.pose.bones.get(n);return arm.matrix_world@p.head
head,hip=pt('mixamorig:Head'),pt('mixamorig:Hips')
# Eye direction is checked in the actual evaluated mesh so a rotated armature can't
# turn a front close-up into a photo of the back of the head.
face=next(o for o in s.objects if o.type=='MESH' and o.name.lower().startswith('face'))
dg=bpy.context.evaluated_depsgraph_get();ev=face.evaluated_get(dg);vs=[ev.matrix_world@v.co for v in ev.data.vertices];eye=sum(vs,Vector())/len(vs);forward=eye-head;forward.z=0;forward.normalize();side=Vector((-forward.y,forward.x,0))
def area(name,p,en,size,color):
 l=bpy.data.lights.new(name,'AREA');l.energy=en;l.shape='DISK';l.size=size;l.color=color;o=bpy.data.objects.new(name,l);s.collection.objects.link(o);o.location=p;o.rotation_euler=(head-o.location).to_track_quat('-Z','Y').to_euler()
area('Key',head+forward*1.6+side*1.3+Vector((0,0,2)),105,2.0,(1,.94,.86));area('Rim',head-forward*1.1-side*1.6+Vector((0,0,1.4)),140,1.6,(.80,.92,1))
cam=bpy.data.objects.new('Character QA camera',bpy.data.cameras.new('Portrait'));s.collection.objects.link(cam);s.camera=cam
out=Path(out);out.mkdir(parents=True,exist_ok=True)
for tag,zoom,ang in [('front',.66,.08),('three-quarter',.87,.58),('side',1.0,1.28),('full',2.75,.5)]:
 target=head+Vector((0,0,.035)) if tag!='full' else hip+Vector((0,0,-.10));cam.location=target+(forward*math.cos(ang)+side*math.sin(ang))*zoom+Vector((0,0,.045 if zoom<2 else .19));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=49 if zoom<2 else 38
 s.render.filepath=str(out.resolve()/(tag+'.png'));bpy.ops.render.render(write_still=True)
