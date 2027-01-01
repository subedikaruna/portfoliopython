"""Renders the felt toys: python toys.py /full/path/out.png rocket|star 560 64. See mascot.py for the setup."""
import bpy, sys, math, random
from mathutils import Vector, noise
out, pose, W, S = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return tuple(x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
def mat(name, col, rough=.5, coat=0, sss=0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=lin(col); b.inputs['Roughness'].default_value=rough
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.1,.04,.03)
    return m
def furmat(root='#c80c40', mid='#ff3f69', tip='#ff8f83'):
    m=bpy.data.materials.new('fur'); m.use_nodes=True; t=m.node_tree; n=t.nodes; n.clear()
    o=n.new('ShaderNodeOutputMaterial'); i=n.new('ShaderNodeHairInfo'); r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    e[0].position=.15; e[0].color=lin(root); e[1].position=1; e[1].color=lin(tip); x=r.color_ramp.elements.new(.6); x.color=lin(mid)
    hsv=n.new('ShaderNodeHueSaturation'); mr=n.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=.72; mr.inputs['To Max'].default_value=1.2
    d=n.new('ShaderNodeBsdfDiffuse'); tr=n.new('ShaderNodeBsdfTranslucent'); g=n.new('ShaderNodeBsdfHair'); m1=n.new('ShaderNodeMixShader'); m2=n.new('ShaderNodeMixShader')
    m1.inputs[0].default_value=.35; m2.inputs[0].default_value=.14
    g.inputs['RoughnessU'].default_value=.25; g.inputs['RoughnessV'].default_value=.5; g.inputs['Color'].default_value=(1,.75,.7,1)
    l=t.links.new; l(i.outputs['Intercept'],r.inputs[0]); l(i.outputs['Random'],mr.inputs['Value']); l(mr.outputs[0],hsv.inputs['Value'])
    l(r.outputs[0],hsv.inputs['Color']); l(hsv.outputs[0],d.inputs[0]); l(hsv.outputs[0],tr.inputs[0])
    l(d.outputs[0],m1.inputs[1]); l(tr.outputs[0],m1.inputs[2]); l(m1.outputs[0],m2.inputs[1]); l(g.outputs[0],m2.inputs[2]); l(m2.outputs[0],o.inputs[0]); return m
def setmat(o,*ms):
    o.data.materials.clear()
    for m in ms:o.data.materials.append(m)
    return o
def smooth(o):
    for p in o.data.polygons:p.use_smooth=True
    return o
def sphere(loc,r,scale=(1,1,1),sub=5):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=r,location=loc); o=bpy.context.object; o.scale=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return smooth(o)
def fur(o, keep, length, parents, kids, comb=(0,0,-.5), rad=.0045, seed=1, m=None, rough=.05, clump=.25):
    """hair grows only on faces whose centre passes keep(v)->length factor (0 = none)"""
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.duplicate(); e=bpy.context.object
    import bmesh; b=bmesh.new(); b.from_mesh(e.data); mw=e.matrix_world
    bmesh.ops.delete(b,geom=[f for f in b.faces if keep(mw@f.calc_center_median())<=0],context='FACES'); b.to_mesh(e.data); b.free()
    vg=e.vertex_groups.new(name='len')
    for v in e.data.vertices: vg.add([v.index],max(.02,min(1,keep(mw@v.co))),'REPLACE')
    e.modifiers.new('fur','PARTICLE_SYSTEM'); ps=e.particle_systems[0]; ps.seed=seed; ps.vertex_group_length='len'; s=ps.settings
    setmat(e, m)
    s.type='HAIR'; s.count=parents; s.hair_step=5; s.render_step=5; s.use_advanced_hair=True
    s.normal_factor=length/4; s.object_align_factor=[x*length/4 for x in comb]; s.factor_random=.1*length/4
    s.child_type='INTERPOLATED'; s.rendered_child_count=kids; s.child_length=1; s.clump_factor=clump; s.clump_shape=.3
    s.roughness_1=rough; s.roughness_1_size=.6; s.roughness_2=rough*1.6; s.roughness_endpoint=.04
    s.root_radius=1; s.tip_radius=.15; s.radius_scale=rad; s.material=1
    e.show_instancer_for_render=False
    return e
def curve(pts, r, m):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=6; c.use_fill_caps=True
    s=c.splines.new('NURBS'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_endpoint_u=True; s.order_u=3; s.resolution_u=24
    o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); c.materials.append(m); return o


from math import radians as R
def lathe(prof,m,sub=64):
    import bmesh; b=bmesh.new(); me=bpy.data.meshes.new('l'); rows=[[b.verts.new((r*math.cos(2*math.pi*k/sub),r*math.sin(2*math.pi*k/sub),z)) for k in range(sub)] for r,z in prof]
    for a,c in zip(rows,rows[1:]):
        for k in range(sub): b.faces.new((a[k],a[(k+1)%sub],c[(k+1)%sub],c[k]))
    b.normal_update(); b.to_mesh(me); o=bpy.data.objects.new('l',me); sc.collection.objects.link(o); smooth(o); return setmat(o,m)
root=bpy.data.objects.new('root',None); sc.collection.objects.link(root)
def soft(o,L,n,m,k=40,keep=lambda v:1): return fur(o,keep,L,n,k,m=m,comb=(0,0,-.3),rad=.006,clump=.2,rough=.03)
if pose=='rocket':
    pf=furmat('#e8603f','#ff9a78','#ffc4a4'); ps=mat('p','#f0805e',.7); cf=furmat('#e0285a','#ff5c80','#ffa09a'); cs=mat('q','#e03a5e',.7); cream=mat('cream','#ffe3cc',.3,coat=.7,sss=.2)
    N=40; prof=[(max(.002,.44*math.sin(math.pi*(.16+.84*t))**.75),-.85+1.85*t) for t in [q/N for q in range(N+1)]]
    b=lathe(prof,ps); soft(b,.05,5000,pf,60,lambda v:0 if v.z>.58 or (v.y<0 and math.hypot(v.x,v.z-.16)<.19) else 1)
    b2=lathe([(r*1.0,z) for r,z in prof if z>.56],cs); soft(b2,.055,1500,cf,60)
    bpy.ops.mesh.primitive_torus_add(major_radius=.185,minor_radius=.05,location=(0,-.43,.16),rotation=(R(90),0,0)); setmat(smooth(bpy.context.object),cream)
    setmat(sphere((0,-.40,.16),.17,(1,.4,1)),mat('glass','#203a44',.1,coat=1))
    for a in(-155,-25,90):
        x,y=math.cos(R(a)),math.sin(R(a)); f=sphere((0,0,0),.36,(.95,.30,1.2)); f.location=(x*.45,y*.45,-.62); f.rotation_euler=(0,R(32),R(a)); bpy.context.view_layer.update()
        bpy.ops.object.select_all(action='DESELECT'); f.select_set(True); bpy.context.view_layer.objects.active=f; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
        setmat(f,cs); soft(f,.055,1400,cf,60)
    bpy.ops.mesh.primitive_torus_add(major_radius=.2,minor_radius=.075,location=(0,0,-.9)); setmat(smooth(bpy.context.object),cream)
    rot=(R(12),R(48),R(8)); dist=5.2
else:
    sf=furmat('#d81e56','#ff6a94','#ffb0b8'); ss=mat('s','#ef4d78',.7)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160,ring_count=100,radius=1); o=smooth(bpy.context.object)
    for v in o.data.vertices:
        a=math.atan2(v.co.z,v.co.x)-math.pi/2; rr=.70+.25*(.5+.5*math.cos(5*a))**1.0; h=math.hypot(v.co.x,v.co.z)
        k=1-(1-rr)*h**1.3; v.co.x*=k; v.co.z*=k; v.co.y*=.42*(.8+.2*rr)
    setmat(o,ss); soft(o,.12,7000,sf,60); rot=(0,R(14),R(18)); dist=4.9
bpy.context.view_layer.update()
for o in list(sc.collection.all_objects):
    if o is not root and o.parent is None: o.parent=root
root.rotation_euler=rot
def area(loc,to,size,power,col):
    l=bpy.data.lights.new('l','AREA'); l.size=size; l.energy=power; l.color=lin(col)[:3]; o=bpy.data.objects.new('l',l); sc.collection.objects.link(o)
    o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area((-2.5,-5,3.5),(0,0,0),3,470,'#fff4ea'); area((3.5,-4,-.5),(0,0,0),4,190,'#ffd9e4')
area((-3.2,2.2,2.2),(0,0,.1),2,620,'#ffa62e'); area((3.2,2.2,2.4),(0,0,.1),2,620,'#ffa62e'); area((0,2.5,3.8),(0,0,.5),2,330,'#ffb83e')
area((0,-5,0),(0,0,0),4,200,'#fff0ea')
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,.97,.96,1); w.node_tree.nodes['Background'].inputs[1].default_value=.45
cam=bpy.data.cameras.new('c'); cam.lens=80; co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
co.location=(0,-dist*1.35,0); co.rotation_euler=(Vector((0,0,0))-co.location).to_track_quat('-Z','Y').to_euler()
r=sc.render; r.engine='CYCLES'; r.resolution_x=W; r.resolution_y=W; r.film_transparent=True; r.filepath=out
sc.cycles.samples=S; sc.cycles.use_denoising=S<400; sc.view_settings.view_transform='Standard'; sc.cycles.max_bounces=5
r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'
bpy.ops.render.render(write_still=True)
