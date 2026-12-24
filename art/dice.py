# Run with Blender 4.3 in background from repository root
import bpy as b, math, mathutils as m
from math import radians as rad
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine="CYCLES"
s.cycles.samples=45
s.cycles.use_denoising=False
s.render.resolution_x=s.render.resolution_y=1440
s.render.film_transparent=True
s.render.image_settings.file_format='PNG'
s.render.filepath='//dice.png'
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Room')
s.world.color=(.16,.18,.24)
def material(c,rough=.25,metal=.08,grain=True):
 mat=b.data.materials.new('Resin');mat.use_nodes=True
 ns=mat.node_tree.nodes; link=mat.node_tree.links.new
 bs=ns.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*c,1)
 bs.inputs['Roughness'].default_value=rough
 bs.inputs['Metallic'].default_value=metal
 bs.inputs['Coat Weight'].default_value=.22 if grain else 0
 if grain:
  n=ns.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=165
  bump=ns.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.21;bump.inputs['Distance'].default_value=.008
  link(n.outputs[0],bump.inputs['Height']); link(bump.outputs[0],bs.inputs['Normal'])
 return mat
green=material((.53,1.15,.004),.26)
white=material((.83,.86,.85),.26)
slate=material((.021,.03,.047),.36,.15)
ink=material((.001,.002,.004),.56,.01,False)
chalk=material((.89,.95,.96),.29,0,False)
V=m.Vector
def bevel(o,w,k):
 mod=o.modifiers.new('Round','BEVEL');mod.width=w;mod.segments=k;mod.harden_normals=True
def bake(o):
 b.context.view_layer.objects.active=o
 for mod in list(o.modifiers):b.ops.object.modifier_apply(modifier=mod.name)
def skull(parent):
 shape=[(0,.53),(.25,.5),(.45,.35),(.54,.13),(.51,-.16),(.32,-.24),(.31,-.43),(.19,-.49),(.16,-.33),(.10,-.33),(.09,-.5)]
 a=shape+[(-x,y) for x,y in shape[:0:-1]]
 def extrude(pts,z,h,mat):
  n=len(pts);me=b.data.meshes.new('Insignia')
  me.from_pydata([(x,y,t) for t in [z,z+h] for x,y in pts],[],[list(range(n)),list(range(2*n-1,n-1,-1))]+[ (i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)])
  ob=b.data.objects.new('insignia',me);b.context.collection.objects.link(ob);ob.parent=parent;me.materials.append(mat);bevel(ob,.012,4)
 extrude(a,.986,.022,ink)
 for sign in [-1,1]:
  pts=[(.08*sign,.05),(.40*sign,.18),(.39*sign,.0),(.32*sign,-.09),(.18*sign,-.11),(.095*sign,-.07)]
  extrude(pts[::sign],1.003,.012,green)
 extrude([(0,-.1),(.075,-.235),(-.075,-.235)],1.003,.012,green)
def die(pos,size,angles,base,faces):
 parent=b.data.objects.new('Die',None);b.context.collection.objects.link(parent)
 b.ops.mesh.primitive_cube_add()
 o=b.context.object;o.data.materials.append(base);o.parent=parent;bevel(o,.18,10);bake(o)
 holes=[]
 for axis,f in zip([(0,0,1),(-1,0,0),(1,0,0),(0,1,0),(0,-1,0)],faces):
  if not f: continue
  if f==1 and base==green:skull(parent);continue
  q=V((0,0,1)).rotation_difference(V(axis))
  for i,j in [(0,0)]*(f%2)+[(-1,1),(1,-1)]*(f>=2)+[(-1,-1),(1,1)]*(f>=4)+[(1,0),(-1,0)]*(f==6):
   x=i*.475;y=j*.475
   b.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,radius=.205,location=q@V((x,y,1.112)))
   hole=b.context.object;holes.append(hole)
   b.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,radius=1,location=q@V((x,y,.947)))
   pip=b.context.object;pip.rotation_euler=q.to_euler();pip.scale=(.168,.168,.047);pip.parent=parent
   pip.data.materials.append(chalk if base==slate else ink)
   for p in pip.data.polygons:p.use_smooth=True
 b.ops.object.select_all(action='DESELECT')
 for a in holes:a.select_set(True)
 b.context.view_layer.objects.active=holes[0];b.ops.object.join();h=b.context.object
 mod=o.modifiers.new('dimples','BOOLEAN');mod.operation='DIFFERENCE';mod.object=h
 bake(o);b.data.objects.remove(h,do_unlink=True);bevel(o,.013,3)
 for p in o.data.polygons:p.use_smooth=True
 o.modifiers.new('surface','WEIGHTED_NORMAL')
 parent.location=pos;parent.rotation_euler=[rad(x) for x in angles];parent.scale=(size,)*3
die((.61,1.41,-.5),.965,(24,31,22),white,[5,2,0,6,0])
die((1.48,-1.05,.3),.88,(30,-31,-27),slate,[4,0,6,2,0])
die((-.96,-.32,2.25),1.26,(24,-29,-17),green,[1,0,5,3,0])
def light(pos,e,c,size,y):
 b.ops.object.light_add(type='AREA',location=pos)
 l=b.context.object;l.rotation_euler=(V((0,0,1))-V(pos)).to_track_quat('-Z','Y').to_euler()
 l.data.energy=e;l.data.color=c;l.data.shape='RECTANGLE';l.data.size=size;l.data.size_y=y
light((-4,6,7),670,(1,.99,.96),5,4)
light((6,3,3),320,(.77,.86,1),4,1)
light((-4,-3,.3),460,(.76,1,.2),4,1)
light((0,5,-4),850,(.79,.83,1),4,3)
light((3,-4,-1),180,(.67,.8,1),3,.6)
b.ops.object.camera_add(location=(0,0,14))
s.camera=b.context.object;s.camera.data.type='ORTHO';s.camera.data.ortho_scale=6.6
b.ops.render.render(write_still=True)
