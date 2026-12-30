"""Small modelling kit for the card scenes (Blender as a module).
Picture plane: x in [-2.5, 2.5], z in [-0.7, 6.3] at y = 0; the camera looks along +y."""
import bpy, bmesh, math, random, os, sys, time
from mathutils import Vector, Matrix, noise, Euler
R=random.Random(1)
def rad(*a): return tuple(math.radians(v) for v in a)
def hexc(h,a=1.0):
    if not isinstance(h,str): return tuple(h)+((a,) if len(h)==3 else ())
    h=h.lstrip("#"); h="".join(q*2 for q in h) if len(h)==3 else h; c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return tuple((v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for v in c)+(a,)

def reset(seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True); R.seed(seed); _M.clear()
    s=bpy.context.scene; s.render.engine="CYCLES"; c=s.cycles; c.device="CPU"; c.use_denoising=True; c.denoiser="OPENIMAGEDENOISE"
    c.max_bounces=6; c.diffuse_bounces=3; c.glossy_bounces=3; c.transmission_bounces=6; c.transparent_max_bounces=12; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=4
    s.view_settings.view_transform="Khronos PBR Neutral"; s.view_settings.exposure=.12
    s.render.resolution_x=600; s.render.resolution_y=840; s.render.image_settings.file_format="PNG"
    cam=bpy.data.cameras.new("c"); o=bpy.data.objects.new("c",cam); s.collection.objects.link(o); s.camera=o
    view()
    return s
def view(height=7.0,cz=2.8,pitch=8,dist=20,dof=None,x=0):
    o=bpy.context.scene.camera; cam=o.data; cam.sensor_fit="VERTICAL"; cam.sensor_height=24
    p=math.radians(pitch); o.location=(x,-dist*math.cos(p),cz+dist*math.sin(p)); o.rotation_euler=(math.pi/2-p,0,0)
    cam.lens=24*dist/height; cam.clip_end=500
    if dof: cam.dof.use_dof=True; cam.dof.focus_distance=dist; cam.dof.aperture_fstop=dof

# --- world and light -------------------------------------------------------------------
def sky(stops,light=None,strength=1.0):
    """Background painted from the bottom to the top of the picture; `light` is what the scene receives."""
    w=bpy.data.worlds.new("w"); bpy.context.scene.world=w; w.use_nodes=True; n=w.node_tree.nodes; l=w.node_tree.links; n.clear()
    out=n.new("ShaderNodeOutputWorld"); mix=n.new("ShaderNodeMixShader"); lp=n.new("ShaderNodeLightPath"); a=n.new("ShaderNodeBackground"); b=n.new("ShaderNodeBackground")
    tc=n.new("ShaderNodeTexCoord"); sep=n.new("ShaderNodeSeparateXYZ"); r=n.new("ShaderNodeValToRGB"); r.color_ramp.interpolation="EASE"
    e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for el,(p,c) in zip(e,stops): el.position=p; el.color=hexc(c)
    l.new(tc.outputs["Window"],sep.inputs[0]); l.new(sep.outputs["Y"],r.inputs[0]); l.new(r.outputs[0],b.inputs[0]); b.inputs[1].default_value=1
    a.inputs[0].default_value=hexc(light or stops[-1][1]); a.inputs[1].default_value=strength
    l.new(lp.outputs["Is Camera Ray"],mix.inputs[0]); l.new(a.outputs[0],mix.inputs[1]); l.new(b.outputs[0],mix.inputs[2]); l.new(mix.outputs[0],out.inputs[0])
def lamp(loc,power,color="#ffffff",size=3,target=(0,0,2.5)):
    d=bpy.data.lights.new("a","AREA"); d.energy=power; d.color=hexc(color)[:3]; d.size=size; o=link(bpy.data.objects.new("a",d)); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); o.visible_camera=False; return o
def glow(loc,power,color="#ffb866",r=.1):
    d=bpy.data.lights.new("p","POINT"); d.energy=power; d.color=hexc(color)[:3]; d.shadow_soft_size=r; o=link(bpy.data.objects.new("p",d)); o.location=loc; o.visible_camera=False; return o
def day(key=900,fill=.75,warm="#fff1dc",rim=350,light="#dfeaf5"):
    lamp((-6,-8,10),key,warm,4); lamp((6,6,8),rim,"#ffffff",4)
def face_light(p=260,c="#ffe6d0"): lamp((0,-11,4),p,c,4,(0,0,2))
def night(key=350,cool="#9db8ff",rim=700,rimc="#ffb36b"):
    lamp((-6,-8,9),key,cool,4); lamp((6,5,7),rim,rimc,3); lamp((-7,4,5),rim*.6,cool,3)

# --- materials -------------------------------------------------------------------------
_M={}
def mat(color,rough=.55,metal=0,sss=0,coat=0,emit=0,trans=0,alpha=1,bump=0,bscale=8,vary=0,vscale=3,color2=None,sheen=0,grad=None):
    k=repr((color,rough,metal,sss,coat,emit,trans,alpha,bump,bscale,vary,vscale,color2,sheen,grad))
    if k in _M: return _M[k]
    m=bpy.data.materials.new("m"); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=next(x for x in n if x.type=="BSDF_PRINCIPLED"); I=b.inputs
    I["Base Color"].default_value=hexc(color); I["Roughness"].default_value=rough; I["Metallic"].default_value=metal
    if sss: I["Subsurface Weight"].default_value=sss; I["Subsurface Radius"].default_value=(1,.55,.4); I["Subsurface Scale"].default_value=.25
    if coat: I["Coat Weight"].default_value=coat; I["Coat Roughness"].default_value=.08
    if emit: I["Emission Color"].default_value=hexc(color); I["Emission Strength"].default_value=emit
    if trans: I["Transmission Weight"].default_value=trans; I["IOR"].default_value=1.33
    if alpha<1: I["Alpha"].default_value=alpha
    if sheen: I["Sheen Weight"].default_value=sheen
    tc=n.new("ShaderNodeTexCoord")
    if vary or color2:
        t=n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value=vscale; t.inputs["Detail"].default_value=5; l.new(tc.outputs["Object"],t.inputs["Vector"])
        r=n.new("ShaderNodeValToRGB"); c=hexc(color); c2=hexc(color2) if color2 else tuple(v*(1-vary) for v in c[:3])+(1,)
        r.color_ramp.elements[0].position=.36; r.color_ramp.elements[1].position=.64; r.color_ramp.elements[0].color=c2; r.color_ramp.elements[1].color=c
        l.new(t.outputs[0],r.inputs[0]); l.new(r.outputs[0],I["Base Color"])
    if grad: # (axis, from, to, colour at the end)
        ax,f,to,c2=grad; s=n.new("ShaderNodeSeparateXYZ"); g=n.new("ShaderNodeNewGeometry"); l.new(g.outputs["Position"],s.inputs[0]); mr=n.new("ShaderNodeMapRange"); mr.inputs[1].default_value=f; mr.inputs[2].default_value=to; l.new(s.outputs["XYZ".index(ax.upper())],mr.inputs[0])
        r=n.new("ShaderNodeValToRGB"); r.color_ramp.interpolation="EASE"; r.color_ramp.elements[0].color=hexc(color); r.color_ramp.elements[1].color=hexc(c2); l.new(mr.outputs[0],r.inputs[0]); l.new(r.outputs[0],I["Base Color"])
        if emit: l.new(r.outputs[0],I["Emission Color"])
    if bump:
        t=n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value=bscale; t.inputs["Detail"].default_value=6; l.new(tc.outputs["Object"],t.inputs["Vector"]); bp=n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value=bump; bp.inputs["Distance"].default_value=.1; l.new(t.outputs[0],bp.inputs["Height"]); l.new(bp.outputs[0],I["Normal"])
    _M[k]=m; return m
clay=lambda c,**k: mat(c,**{**dict(rough=.6,sss=.15),**k})
glaze=lambda c,**k: mat(c,**{**dict(rough=.22,coat=.8,sss=.1),**k})
gold=lambda c="#f2b83a",**k: mat(c,**{**dict(rough=.24,metal=1),**k})
EYE="#0b0708"

# --- objects ---------------------------------------------------------------------------
def link(o): bpy.context.scene.collection.objects.link(o); return o
def _obj(me,m,loc=(0,0,0),rot=(0,0,0),scale=(1,1,1),smooth=True):
    o=link(bpy.data.objects.new("o",me)); o.location=loc; o.rotation_euler=rad(*rot); o.scale=(scale,)*3 if isinstance(scale,(int,float)) else scale
    if m: me.materials.append(m)
    if smooth: me.shade_smooth()
    return o
def _bm(f):
    me=bpy.data.meshes.new("m"); b=bmesh.new(); f(b); b.to_mesh(me); b.free(); return me
def ball(loc,r,m=None,rot=(0,0,0),seg=32): return _obj(_bm(lambda b:bmesh.ops.create_uvsphere(b,u_segments=seg,v_segments=seg//2,radius=1)),m,loc,rot,r)
def box(loc,size,m=None,rot=(0,0,0),bevel=.04,seg=3):
    def f(b):
        bmesh.ops.create_cube(b,size=1); bmesh.ops.scale(b,vec=size,verts=b.verts)
        if bevel: bmesh.ops.bevel(b,geom=b.edges[:],offset=min(bevel,min(size)*.45),segments=seg,affect="EDGES",profile=.5)
    return _obj(_bm(f),m,loc,rot,smooth=False)
def cyl(loc,r,h,m=None,rot=(0,0,0),r2=None,seg=48,bevel=.03):
    def f(b):
        bmesh.ops.create_cone(b,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h)
        if bevel: bmesh.ops.bevel(b,geom=[e for e in b.edges if len(e.link_faces)==2 and any(len(q.verts)>4 for q in e.link_faces)],offset=bevel,segments=3,affect="EDGES")
    o=_obj(_bm(f),m,loc,rot); return smooth_angle(o)
def smooth_angle(o,a=40):
    me=o.data; b=bmesh.new(); b.from_mesh(me)
    for e in b.edges:
        if len(e.link_faces)==2 and e.calc_face_angle(0)>math.radians(a): e.smooth=False
    b.to_mesh(me); b.free(); return o
def torus(loc,R_,r,m=None,rot=(0,0,0),arc=360,seg=64):
    pts=[(R_*math.cos(math.radians(a)),R_*math.sin(math.radians(a)),0) for a in [arc*i/seg for i in range(seg+(arc<360))]]
    o=tube(pts,r,m,closed=arc>=360); o.location=loc; o.rotation_euler=rad(*rot); return o
def tube(pts,r,m=None,closed=False,smooth=True,res=6,flat=None):
    """Curve through points; r: one radius or one per point. flat: scale of the section (ribbon)."""
    c=bpy.data.curves.new("c","CURVE"); c.dimensions="3D"; c.bevel_depth=1; c.bevel_resolution=res; c.resolution_u=6; c.use_fill_caps=True
    rs=r if isinstance(r,(list,tuple)) else [r]*len(pts)
    if len(rs)!=len(pts): rs=[_lerp(rs,i/(len(pts)-1)) for i in range(len(pts))]
    sp=c.splines.new("NURBS" if smooth and len(pts)>2 else "POLY"); sp.points.add(len(pts)-1)
    for p,q,rr in zip(sp.points,pts,rs): p.co=(*q,1); p.radius=rr
    if sp.type=="NURBS": sp.order_u=min(4,len(pts)); sp.use_endpoint_u=not closed; sp.resolution_u=6
    sp.use_cyclic_u=closed
    o=link(bpy.data.objects.new("o",c)); return to_mesh(o,m)
def _lerp(a,t): x=t*(len(a)-1); i=min(int(x),len(a)-2); return a[i]+(a[i+1]-a[i])*(x-i) if len(a)>1 else a[0]
def to_mesh(o,m=None,smooth=True):
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); n=link(bpy.data.objects.new("o",me)); n.matrix_world=o.matrix_world.copy(); bpy.data.objects.remove(o)
    me.materials.clear(); m and me.materials.append(m); smooth and me.shade_smooth(); return n
def lathe(profile,m=None,loc=(0,0,0),rot=(0,0,0),scale=1,seg=72,smooth=True,flutes=0,fdepth=0):
    """profile: [(radius, z)], bottom to top; optional scalloped edge."""
    if smooth and len(profile)>2: profile=spline(profile,5)
    v=[];f=[]
    for r,z in profile:
        for k in range(seg):
            a=2*math.pi*k/seg; q=r*(1+fdepth*math.cos(flutes*a)) if flutes else r; v.append((q*math.cos(a),q*math.sin(a),z))
    for i in range(len(profile)-1):
        for k in range(seg): f.append((i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k))
    me=bpy.data.meshes.new("m"); me.from_pydata(v,[],f); me.update(); return _obj(me,m,loc,rot,scale)
def spline(p,k=5):
    q=[p[0]]+list(p)+[p[-1]]; out=[]
    for i in range(1,len(q)-2):
        for s in range(k):
            t=s/k; out.append(tuple(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3) for a,b,c,d in zip(q[i-1],q[i],q[i+1],q[i+2])))
    return out+[tuple(p[-1])]
def slab(pts,depth,m=None,loc=(0,0,0),rot=(0,0,0),scale=1,bevel=.03,round_=False,holes=()):
    """A flat shape drawn in x/z, thick along y."""
    c=bpy.data.curves.new("c","CURVE"); c.dimensions="2D"; c.fill_mode="BOTH"; c.extrude=max(0,depth/2-bevel); c.bevel_depth=bevel; c.bevel_resolution=3
    for ring in (pts,*holes):
        q=spline(list(ring)+[ring[0]],6)[:-1] if round_ else ring; sp=c.splines.new("POLY"); sp.points.add(len(q)-1); sp.use_cyclic_u=True
        for p,a in zip(sp.points,q): p.co=(a[0],a[1],0,1)
    o=link(bpy.data.objects.new("o",c)); o=to_mesh(o,m,False); o.data.transform(Matrix.Rotation(math.pi/2,4,"X")); o.location=loc; o.rotation_euler=rad(*rot); o.scale=(scale,)*3 if isinstance(scale,(int,float)) else scale; return smooth_angle(_sm(o),35)
def _sm(o): o.data.shade_smooth(); return o
def fuse(objs,m,voxel=.05,it=10,factor=.5):
    """Melts several solids into one smooth body."""
    bpy.context.view_layer.update(); b=bmesh.new()
    for o in objs:
        t=o.data.copy(); t.transform(o.matrix_world); b.from_mesh(t); bpy.data.objects.remove(o)
    me=bpy.data.meshes.new("m"); b.to_mesh(me); b.free(); me.materials.clear(); o=_obj(me,None)
    a=o.modifiers.new("r","REMESH"); a.mode="VOXEL"; a.voxel_size=voxel; a=o.modifiers.new("s","SMOOTH"); a.factor=factor; a.iterations=it
    return to_mesh(o,m)
def fur(o,color,length=.12,n=6000,kids=14,tip=None,rough=.12,rad_=.012,m=None):
    """Plush coat."""
    hm=bpy.data.materials.new("h"); hm.use_nodes=True; I=next(x for x in hm.node_tree.nodes if x.type=="BSDF_PRINCIPLED").inputs
    I["Base Color"].default_value=hexc(color); I["Roughness"].default_value=.75; I["Sheen Weight"].default_value=.35; I["Subsurface Weight"].default_value=.0; I["Emission Color"].default_value=hexc(color); I["Emission Strength"].default_value=.07; o.data.materials.append(hm)
    md=o.modifiers.new("h","PARTICLE_SYSTEM"); s=md.particle_system.settings; s.type="HAIR"; s.count=n; s.hair_length=length; s.hair_step=3; s.child_type="INTERPOLATED"; s.rendered_child_count=kids; s.child_percent=1; s.child_length=1; s.roughness_1=rough*.3; s.roughness_endpoint=rough; s.clump_factor=.25
    s.root_radius=rad_/.01*.1; s.tip_radius=.02; s.radius_scale=.1; s.material=len(o.data.materials); s.use_advanced_hair=True; s.normal_factor=length*.0+.02; s.tangent_factor=0
    return o
def copy(o,loc,rot=None,scale=None):
    n=link(o.copy()); n.location=loc
    if rot is not None: n.rotation_euler=rad(*rot)
    if scale is not None: n.scale=(scale,)*3 if isinstance(scale,(int,float)) else scale
    return n
def group(objs,loc=(0,0,0),rot=(0,0,0),scale=1):
    e=link(bpy.data.objects.new("e",None))
    for o in objs:
        if o.parent is None: o.parent=e
    e.location=loc; e.rotation_euler=rad(*rot); e.scale=(scale,)*3 if isinstance(scale,(int,float)) else scale; return e
class made:
    """with made() as g: … → g.objs: everything created inside."""
    def __enter__(s): s.b=set(bpy.data.objects); return s
    def __exit__(s,*a): s.objs=[o for o in bpy.data.objects if o not in s.b]
    def place(s,loc=(0,0,0),rot=(0,0,0),scale=1): return group(s.objs,loc,rot,scale)
def clone(g,loc,rot=(0,0,0),scale=1):
    n=[]; mp={}
    for o in g.objs:
        c=link(o.copy()); mp[o]=c; n.append(c)
    for o,c in mp.items(): c.parent=mp.get(o.parent)
    return group([c for c in n if c.parent is None],loc,rot,scale)

# --- landscape -------------------------------------------------------------------------
def ground(m,z=0,amp=.0,scale=.4,size=60,res=120,y0=-8,fn=None):
    v=[];f=[]
    for j in range(res+1):
        for i in range(res+1):
            x=(i/res-.5)*size; y=y0+(j/res)*size; h=noise.fractal(Vector((x*scale,y*scale,3.1)),1,2,4)*amp if amp else 0
            v.append((x,y,z+(fn(x,y) if fn else 0)+h))
    for j in range(res):
        for i in range(res): a=j*(res+1)+i; f.append((a,a+1,a+res+2,a+res+1))
    me=bpy.data.meshes.new("g"); me.from_pydata(v,[],f); me.update(); return _obj(me,m)
def peak(x,y,h,w,m,seed=0,sharp=1.2,rough=.35,res=90,snow=None,z=0):
    """One mountain, ridged; snow: (material, height fraction)."""
    v=[];f=[];sf=[]
    def H(px,py):
        d=math.hypot(px,py*1.3)/w; b=max(0,1-d)**sharp
        rg=noise.ridged_multi_fractal(Vector((px*1.1/w*2+seed*7.1,py*1.1/w*2,seed)),.9,2.1,5,1,2)*.5
        return h*(b*(1-rough)+b*rg*rough)
    for j in range(res+1):
        for i in range(res+1): px=(i/res*2-1)*w; py=(j/res*2-1)*w; v.append((px,py,H(px,py)))
    for j in range(res):
        for i in range(res): a=j*(res+1)+i; f.append((a,a+1,a+res+2,a+res+1))
    me=bpy.data.meshes.new("p"); me.from_pydata(v,[],f); me.update(); o=_obj(me,m,(x,y,z))
    if snow:
        me.materials.append(snow[0])
        for p in me.polygons:
            c=p.center; k=c.z/h+noise.noise(c*2.2)*.12+(p.normal.z-.6)*.35
            if k>snow[1]: p.material_index=1
    return o
def karst(x,y,h,w,m,seed=0,z=0):
    prof=[(w,0),(w*.95,h*.25),(w*.8,h*.6),(w*.5,h*.88),(w*.18,h*.99),(.01,h)]; o=lathe(prof,m,(x,y,z),seg=64)
    for p in o.data.vertices:
        n=noise.fractal(Vector((p.co.x*1.4/w+seed*3,p.co.y*1.4/w,p.co.z*1.1/w)),1,2,4)*w*.28; d=Vector((p.co.x,p.co.y,0)); 
        if d.length>.001: p.co+=d.normalized()*n
    return o
def cloud(x,y,z,s=1,m=None,seed=0,flat=.55):
    rr=random.Random(seed); m=m or mat("#ffffff",rough=1,sss=.5); o=[]
    for i in range(9): 
        t=i/8*2-1; o.append(ball((t*1.1+rr.uniform(-.1,.1),rr.uniform(-.25,.25),(1-t*t)*.45*rr.uniform(.6,1.2)),rr.uniform(.3,.5)*(1.15-abs(t)*.55)))
    c=fuse(o,m,.06,6); c.location=(x,y,z); c.scale=(s,s,s*flat/.55); return c
def mist(y,z,h,color="#ffffff",dens=.35,w=30):
    """A veil of fog across the picture, thickest at its middle."""
    m=bpy.data.materials.new("f"); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear(); out=n.new("ShaderNodeOutputMaterial"); mix=n.new("ShaderNodeMixShader"); t=n.new("ShaderNodeBsdfTransparent"); e=n.new("ShaderNodeEmission"); e.inputs[0].default_value=hexc(color)
    tc=n.new("ShaderNodeTexCoord"); s=n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["UV"],s.inputs[0]); r=n.new("ShaderNodeValToRGB"); el=r.color_ramp.elements; el[0].color=(0,0,0,1); el[1].color=(0,0,0,1); q=el.new(.5); q.color=(dens,)*3+(1,); r.color_ramp.interpolation="EASE"
    l.new(s.outputs["Y"],r.inputs[0]); l.new(r.outputs[0],mix.inputs[0]); l.new(t.outputs[0],mix.inputs[1]); l.new(e.outputs[0],mix.inputs[2]); l.new(mix.outputs[0],out.inputs[0])
    me=bpy.data.meshes.new("f"); me.from_pydata([(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[],[(0,1,2,3)]); u=me.uv_layers.new(); 
    for i,c in enumerate([(0,0),(1,0),(1,1),(0,1)]): u.data[i].uv=c
    o=_obj(me,m,(0,y,z)); o.visible_shadow=False; o.visible_diffuse=False; o.visible_glossy=False; return o
def water(m=None,z=0,waves=.25,scale=1.6,color="#3f8fa8",color2=None,stretch=3):
    m=bpy.data.materials.new("w"); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=next(x for x in n if x.type=="BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value=hexc(color); b.inputs["Roughness"].default_value=.08; b.inputs["Coat Weight"].default_value=.5
    tc=n.new("ShaderNodeTexCoord"); mp=n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value=(1,stretch,1); t=n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value=scale; t.inputs["Detail"].default_value=4; bp=n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value=waves; bp.inputs["Distance"].default_value=.3
    l.new(tc.outputs["Object"],mp.inputs[0]); l.new(mp.outputs[0],t.inputs["Vector"]); l.new(t.outputs[0],bp.inputs["Height"]); l.new(bp.outputs[0],b.inputs["Normal"])
    me=_bm(lambda q:bmesh.ops.create_grid(q,x_segments=1,y_segments=1,size=60)); return _obj(me,m,(0,40,z))
def sprinkle(proto,n,xr,yr,zr,sr=(.7,1.2),spin=True):
    for _ in range(n): copy(proto,(R.uniform(*xr),R.uniform(*yr),R.uniform(*zr)),(R.uniform(0,360),R.uniform(0,360),R.uniform(0,360)) if spin else (0,0,R.uniform(0,360)),R.uniform(*sr))
    proto.hide_render=True
def stars(n=120,color="#fff6d8",y=30,s=(.02,.06),e=6):
    p=ball((0,0,0),1,mat(color,emit=e),seg=8); 
    for _ in range(n): copy(p,(R.uniform(-8,8),y,R.uniform(-4,14)),scale=R.uniform(*s)*2.2)
    p.hide_render=True
# --- plants ----------------------------------------------------------------------------
def petal(l,w,m,curl=.25,tip=.6,res=8):
    v=[];f=[]
    for i in range(res+1):
        t=i/res; ww=w*math.sin(math.pi*min(1,t**tip*.93+.04)); 
        for j in range(5): s=j/2-1; v.append((s*ww,l*t,curl*l*(t*t)+abs(s)**2*ww*.45))
    for i in range(res):
        for j in range(4): a=i*5+j; f.append((a,a+1,a+6,a+5))
    me=bpy.data.meshes.new("p"); me.from_pydata(v,[],f); me.update(); o=_obj(me,m); a=o.modifiers.new("t","SOLIDIFY"); a.thickness=.012; a=o.modifiers.new("s","SUBSURF"); a.levels=a.render_levels=1; return o
def flower(loc,s,m,mc,n=5,rot=(0,0,0),open_=35,w=.42,layers=1,tip=.6):
    with made() as g:
        for L in range(layers):
            for i in range(n):
                p=petal(1-L*.18,w,m,.25+L*.2,tip); p.rotation_euler=(math.radians(open_+L*22),0,2*math.pi*(i+L*.5)/n)
        c=ball((0,0,.1),(.14,.14,.1),mc,seg=16)
        for i in range(12): a=2*math.pi*i/12; tube([(0,0,.05),(math.cos(a)*.16,math.sin(a)*.16,.2),(math.cos(a)*.26,math.sin(a)*.26,.32)],.012,mc,res=1); ball((math.cos(a)*.27,math.sin(a)*.27,.34),.035,mc,seg=8)
    return g.place(loc,rot,s)
def branch(p,d,l,r,m,depth=3,tips=None,bend=.35,seg=5,rr=R,kids=2):
    pts=[Vector(p)]; d=Vector(d).normalized()
    for i in range(seg): d=(d+Vector((rr.uniform(-1,1),rr.uniform(-.4,.4),rr.uniform(-.7,1)))*bend).normalized(); pts.append(pts[-1]+d*l/seg)
    tube(pts,[r,r*.55],m,res=3); tips is not None and depth<=2 and tips.extend(pts[1:] if depth==1 else pts[3:])
    if depth>1:
        for k in range(kids+1): q=pts[rr.randint(2,seg)]; branch(q,d+Vector((rr.uniform(-1.3,1.3),rr.uniform(-.5,.5),rr.uniform(-.2,1.1))),l*rr.uniform(.45,.68),r*.5,m,depth-1,tips,bend,seg,rr,kids)
def bamboo(x,y,h,r=.12,lean=0,m=None,leaves=10,seed=0,lm=None):
    rr=random.Random(seed); m=m or glaze("#8dbb4a",vary=.25); lm=lm or mat("#6ea63c",rough=.5,sss=.2); z=0; k=0; joints=[]
    while z<h:
        s=.62+.08*math.sin(k); a=(x+lean*z,y,z); b=(x+lean*(z+s),y,z+s); tube([a,((a[0]+b[0])/2,y,z+s/2),b],[r*1.04,r*.94,r*1.04],m,smooth=False); torus((b[0],y,z+s),r*1.02,.022,mat("#dfe8a0"),seg=20); joints.append(b); z+=s; k+=1
    lf=petal(1,.09,lm,-.18,.55); lf.hide_render=True
    for _ in range(leaves):
        j=joints[rr.randint(len(joints)//3,len(joints)-1)]; sd=rr.choice([-1,1]); e=(j[0]+sd*rr.uniform(.4,.8),y+rr.uniform(-.4,.2),j[2]+rr.uniform(.1,.5)); tube([j,((j[0]+e[0])/2,e[1],j[2]+.25),e],.018,m,res=2)
        for q in range(4): n=copy(lf,e,(rr.uniform(-50,-5),rr.uniform(-30,30),-sd*90+rr.uniform(-60,60)),rr.uniform(.6,1.05)); n.hide_render=False
def grass(n,xr,yr,z=0,h=(.2,.5),m=None):
    m=m or mat("#7fae4b",sss=.2); b=petal(1,.05,m,.35,.45); b.hide_render=True
    for _ in range(n): c=copy(b,(R.uniform(*xr),R.uniform(*yr),z),(R.uniform(50,85),0,R.uniform(0,360)),R.uniform(*h)); c.hide_render=False
# --- Chinese building ------------------------------------------------------------------
def roof(w,d,h,m,ridge,z=0,over=.35,lift=.35,rows=None,trim=None):
    """Hipped roof with raised corners and tile rows."""
    v=[];f=[];N=24;K=8
    def P(u,t): # u along the edge -1..1, t 0 eave → 1 ridge; front slope
        k=(1-t); c=abs(u)**4*k**2; ww=(w/2*(1-t)+w/2*.55*t); dd=d/2*(1-t); return (u*(ww+over*k),-(dd+over*k)-c*over*.5,z+h*max(t,0)**1.35+c*lift)
    for sx in range(4):
        base=len(v); rot=Matrix.Rotation(math.pi/2*sx,3,"Z")
        for i in range(K+1):
            for j in range(N+1):
                u=j/N*2-1; t=i/K; p=P(u,t)
                if sx%2: # side slope: triangle to the ridge end
                    c=abs(u)**4*(1-t)**2; p=(u*(d/2*(1-t)+over*(1-t)),-(w/2*(1-t)+w/2*.55*t+over*(1-t))-c*over*.5,z+h*t**1.35+c*lift)
                q=rot@Vector(p); v.append(tuple(q))
        for i in range(K):
            for j in range(N): a=base+i*(N+1)+j; f.append((a,a+1,a+N+2,a+N+1))
    me=bpy.data.meshes.new("r"); me.from_pydata(v,[],f); me.update(); o=_obj(me,m); a=o.modifiers.new("s","SOLIDIFY"); a.thickness=.05
    n=rows or int(w*7)
    for i in range(n+1):
        u=i/n*2-1; tube([(lambda q:(q[0],q[1]-.01,q[2]+.03))(P(u,t)) for t in (0,.2,.4,.6,.8,1)],.028 if w>1.5 else .018,m,res=2)
        q=P(u,0); ball((q[0],q[1]-.01,q[2]+.02),.035 if w>1.5 else .022,trim or ridge,seg=8)
    tube([(-w/2*.6,0,z+h*1.14),(-w/2*.5,0,z+h+.05),(0,0,z+h+.02),(w/2*.5,0,z+h+.05),(w/2*.6,0,z+h*1.14)],.06 if w>1.5 else .035,ridge)
    for s in(-1,1): tube([(lambda q:(q[0],q[1],q[2]+.05))(P(s,t)) for t in(-.04,.1,.3,.6,1)],.045 if w>1.5 else .028,ridge)
def hall(w,d,h,wall,roofm,ridge,pillar,z=0,cols=4,rh=.8,over=.4,lift=.35,door=None,base=None):
    if base: box((0,0,z+.1),(w+.7,d+.7,.2),base,bevel=.03); z+=.2
    box((0,.1,z+h/2),(w*.92,d*.75,h),wall,bevel=.01)
    for i in range(cols): x=-w/2*.95+w*.95*i/(cols-1); cyl((x,-d/2,z+h/2),.06*max(1,h),h,pillar,seg=20,bevel=0)
    box((0,-d/2,z+h-.06),(w*1.02,.1,.14),pillar,bevel=.01); box((0,-d/2-.03,z+h-.06),(w*.98,.06,.05),ridge,bevel=0)
    if door:
        n=cols-1
        for i in range(n): x=-w/2*.95+w*.95*(i+.5)/n; box((x,-d/2*.72,z+h*.42),(w*.95/n*.72,.06,h*.8),door,bevel=.01)
    roof(w,d,rh,roofm,ridge,z+h,over,lift)
def lantern(loc,s=1,color="#e2301c",e=2.5,ribs=14,tall=.82,tassel=True,g="#f0b53a"):
    with made() as q:
        body=lathe([(.32,-tall),(.7,-tall*.72),(.98,-tall*.25),(1,.05),(.9,tall*.45),(.6,tall*.85),(.32,tall)],mat(color,rough=.6,emit=e,sss=.2)); gm=gold(g)
        for i in range(ribs): a=2*math.pi*i/ribs; tube([(math.cos(a)*r*1.005,math.sin(a)*r*1.005,z) for r,z in((.34,-tall),(.7,-tall*.72),(.98,-tall*.25),(1,.05),(.9,tall*.45),(.6,tall*.85),(.34,tall))],.014,gm,res=1)
        for z in(-tall-.06,tall+.06): cyl((0,0,z),.36,.16,gm,bevel=.03)
        tube([(0,0,tall),(0,0,tall+1.2)],.02,gm,smooth=False)
        if tassel:
            ball((0,0,-tall-.25),.09,gm); 
            for i in range(26): a=R.uniform(0,6.28); r=R.uniform(0,.12); tube([(math.cos(a)*r*.4,math.sin(a)*r*.4,-tall-.3),(math.cos(a)*r,math.sin(a)*r,-tall-.7),(math.cos(a)*r*1.3,math.sin(a)*r*1.3,-tall-1.15)],.014,mat("#d92a18"),res=1)
    q.place(loc,(0,0,0),s); return q
# --- faces -----------------------------------------------------------------------------
def eyes(x,y,z,r=.1,white=False,look=0,color=EYE,shine=True):
    for s in(-1,1):
        ball((s*x,y,z),(r,r*.7,r*1.1),glaze(color,rough=.05)); 
        if white: ball((s*x,y+r*.12,z),(r*1.35,r*.7,r*1.4),glaze("#fffdf6"))
        if shine: ball((s*x-r*.3,y-r*.62,z+r*.42),r*.24,mat("#ffffff",emit=2.5),seg=12)
def critter(c,belly="#fff6e8",ear="round",earin="#f6c3bd",muz=(.44,.3,.34),muzc=None,nose="#d8655a",eye=.17,fl=.09,limb=None,tail=True,tailc=None,n=1.0,smooth_=False,body=1.0,headw=1.0,nosez=3.12,nosey=-1.3,arms=True,nw=.16):
    """A plush animal sitting and looking at us (feet at z=0, head around z=3.4)."""
    F=(lambda o,col,l=fl,k=5000,kid=11: o.data.materials.append(clay(col)) if smooth_ else fur(o,col,l,int(k*n),kid))
    b=body; L=limb or c
    F(fuse([ball((0,.8,1.3),(1.12*b,1.0,1.3)),ball((0,.35,1.95),(.92*b,.8,.9))],None),c)
    for s in(-1,1):
        F(fuse([ball((s*.95*b,.1,.52),(.5,.72,.52)),ball((s*1.02*b,-.55,.28),(.33,.42,.28))],None),L,fl,1800)
        if arms: F(fuse([tube([(s*.58*b,-.3,1.95),(s*.56*b,-.55,1.0),(s*.5*b,-.75,.3)],[.3,.27]),ball((s*.5*b,-.85,.24),(.3,.36,.24))],None),L,fl,1800)
    if belly: F(ball((0,-.32,1.55),(.55*b,.5,.85)),belly,fl,2200)
    h=[ball((0,-.1,3.35),(1.32*headw,1.05,1.12)),ball((-.55*headw,-.55,2.98),(.6,.5,.45)),ball((.55*headw,-.55,2.98),(.6,.5,.45))]
    er=[]
    for s in(-1,1):
        if ear=="round": h.append(ball((s*.95,.1,4.3),(.4,.2,.4))); er.append(ball((s*.95,-.08,4.27),(.23,.1,.25)))
        if ear=="big": h.append(ball((s*1.2,.15,4.35),(.72,.16,.72))); er.append(ball((s*1.2,-.0,4.33),(.5,.09,.52)))
        if ear=="point": h.append(lathe([(.46,0),(.34,.4),(.16,.75),(.02,.92)],None,(s*.82,.1,4.0),(0,s*16,0))); er.append(lathe([(.27,0),(.2,.3),(.08,.55),(.01,.68)],None,(s*.82,-.17,4.08),(4,s*16,0)))
        if ear=="long": h.append(ball((s*.5,.1,5.1),(.3,.17,1.05),rot=(0,s*9,0))); er.append(ball((s*.5,-.05,5.1),(.17,.08,.8),rot=(0,s*9,0)))
        if ear=="side": h.append(ball((s*1.55,.1,3.85),(.52,.16,.27),rot=(0,s*22,0))); er.append(ball((s*1.55,-.04,3.83),(.34,.08,.15),rot=(0,s*22,0)))
        if ear=="flop": h.append(ball((s*1.28,-.05,3.5),(.3,.22,.72),rot=(0,-s*14,0)))
    F(fuse(h,None),c,fl,6500)
    for e in er: F(e,earin,.05,600)
    mc=muzc or belly
    if mc: w,z,d=muz; F(fuse([ball((-w*.8,-1.0,2.95),(w,.32,z)),ball((w*.8,-1.0,2.95),(w,.32,z)),ball((0,-.95,2.72),(w*.8,.3,z*.8))],None),mc,.06,2500)
    eyes(.52*headw,-1.12,3.5,eye)
    if nose: ball((0,nosey,nosez),(nw,.1,nw*.72),glaze(nose))
    for s in(-1,1): ball((s*.92*headw,-.93,3.12),(.17,.06,.11),mat("#f59a94",rough=.9,sss=.4))
    if tail: F(fuse([tube([(.9,1.2,.5),(1.9,1.2,.8),(2.05,1,1.9),(1.7,.9,2.6)],[.24,.2])],None),tailc or c,fl,1600)
def coin(loc,r=.35,rot=(80,0,0)):
    g=gold("#ffc83d"); a=[(math.cos(t/24*6.283)*r,math.sin(t/24*6.283)*r) for t in range(24)]; q=.24*r
    return slab(a,.1*r/.35,g,loc,(rot[0]-90,rot[1],rot[2]),holes=[[(-q,-q),(q,-q),(q,q),(-q,q)]])
def petals(n,c="#ffb7c9",xr=(-2.8,2.8),yr=(-3,4),zr=(0,6.5),s=(.12,.22)): p=petal(1,.42,mat(c,rough=.7,sss=.5),.3); sprinkle(p,n,xr,yr,zr,s)
def motes(n=26,c="#ffd98a",e=14,s=(.02,.045)): sprinkle(ball((0,0,0),1,mat(c,emit=e),seg=8),n,(-2.6,2.6),(-2.5,3),(.2,6.2),s)
def dragonhead(loc,s,skin,g,rot=(0,0,0),mane="#d8402a",jaw=18,belly="#ffe3a0"):
    """Looks towards -y; about 2 units wide at s=1."""
    with made() as q:
        b=fuse([ball((0,.35,.25),(.62,.72,.55)),ball((0,-.45,.05),(.44,.7,.3)),ball((0,-1.0,.08),(.42,.3,.28)),ball((-.2,-1.12,.24),(.19,.2,.17)),ball((.2,-1.12,.24),(.19,.2,.17)),ball((-.36,-.12,.52),(.24,.32,.18)),ball((.36,-.12,.52),(.24,.32,.18))],skin,.035,6)
        j=fuse([ball((0,-.4,-.42),(.36,.66,.14)),ball((0,.2,-.25),(.45,.4,.25))],skin,.035,5); j.rotation_euler=rad(jaw,0,0)
        ball((0,-.45,-.33),(.26,.55,.07),mat("#d23b3b",rough=.3,coat=1),(jaw,0,0))
        for sx in(-1,1):
            ball((sx*.38,-.38,.42),(.17,.1,.17),glaze("#fff3c0",emit=.6)); ball((sx*.39,-.47,.42),(.09,.05,.12),glaze(EYE)); ball((sx*.35,-.51,.48),.03,mat("#fff",emit=3))
            tube([(sx*.62,-.05,.45),(sx*.42,-.42,.66),(sx*.12,-.42,.5)],[.03,.09,.05],g)
            ball((sx*.2,-1.3,.27),(.07,.05,.06),mat("#5a1410"))
            for k in range(4): lathe([(.05,0),(.03,-.12),(.004,-.22)],mat("#fffbe8",coat=1,rough=.2),(sx*(.36-.02*k*k),-1.05+.24*k,-.1))
            tube([(sx*.28,.35,.62),(sx*.5,.7,1.1),(sx*.42,1.15,1.65),(sx*.62,1.5,2.0)],[.11,.09,.06,.02],g); tube([(sx*.47,.8,1.2),(sx*.85,1.0,1.45),(sx*1.0,1.1,1.8)],[.07,.05,.015],g)
            tube([(sx*.36,-1.1,.05),(sx*.95,-1.35,.1),(sx*1.25,-1.2,-.5),(sx*1.75,-1.2,-.35)],[.05,.035,.012],g)
            ball((sx*.72,.3,.5),(.3,.1,.14),skin,(0,-sx*28,sx*25))
            for k in range(7): a=math.radians(-55+k*24); tube([(sx*.45,.5,.2+.08*k-.2),(sx*(.6+.45*math.cos(a)),.75,.15+.55*math.sin(a)),(sx*(.62+.95*math.cos(a)),1.0,.25+1.0*math.sin(a))],[.12,.1,.01],mat(mane,rough=.55,sss=.2,vary=.2),flat=1)
        for k in(-1,0,1): tube([(k*.12,-.75,-.55),(k*.2,-.95,-.85),(k*.3,-.8,-1.2)],[.07,.05,.01],mat(mane,rough=.55,sss=.2))
    q.place(loc,rot,s); return q
def serpent(pts,r,skin,belly,g,spikes=True,mane="#d8402a",scales=True):
    sp=spline(pts,10); n=len(sp); rr=[r*(1-(i/(n-1))**3*.85)*(1 if i>3 else .8+.05*i) for i in range(n)]; tube(sp,rr,skin,res=8)
    for i in range(2,n-1,1):
        a,b=Vector(sp[i-1]),Vector(sp[i+1]) if i+1<n else Vector(sp[i]); d=(b-a).normalized(); up=Vector((0,-.25,1)); up=(up-d*up.dot(d)).normalized(); p=Vector(sp[i])
        if spikes and i%2==0: o=lathe([(rr[i]*.3,0),(rr[i]*.22,rr[i]*.4),(.004,rr[i]*.95)],mat(mane,sss=.2),tuple(p+up*rr[i]*.88)); o.rotation_mode="QUATERNION"; o.rotation_quaternion=(up-d*.45).to_track_quat("Z","X")
        o=torus(tuple(p-up*rr[i]*.12),rr[i]*.93,rr[i]*.09,belly if i%2 else g,seg=20); o.rotation_mode="QUATERNION"; o.rotation_quaternion=d.to_track_quat("Z","X")
    return sp,rr
SKIN="#ffd9bd"
def person(loc,s=1,robe="#4f8fc9",robe2="#f3e3c0",hair="#1c1512",style="bun",arms=((-1,.9),(1,.9)),rot=(0,0,0),face=True,sleeve=None,belt="#d8a63a",skin=SKIN,hands=True,female=False,emit=0,beard=None,extra=None):
    """A small figure in a robe, about 3.6 tall at s=1. arms: hand positions (x, z[, y])."""
    with made() as g:
        rm=mat(robe,rough=.65,sss=.2,emit=emit); r2=mat(robe2,rough=.65,emit=emit); sk=mat(skin,rough=.55,sss=.5,emit=max(.16,emit*.5)); hm=mat(hair,rough=.4,coat=.3)
        lathe([(.01,0),(1.05 if female else .92,0),(1.0 if female else .88,.12),(.72,.75),(.5,1.35),(.52,1.7),(.4,2.05),(.2,2.2)],rm,flutes=10,fdepth=.03); lathe([(1.07 if female else .94,0),(1.03 if female else .92,.14)],r2,smooth=False,flutes=10,fdepth=.03); lathe([(.52,1.28),(.545,1.38),(.52,1.5)],mat(belt,rough=.5))
        for d in(-1,1): tube([(d*.24,-.28,2.16),(d*.02,-.5,1.7),(-d*.12,-.53,1.45)],.06,r2)
        for i,a in enumerate(arms):
            d=-1 if i==0 else 1; hx,hz=a[0],a[1]; hy=a[2] if len(a)>2 else -.45; e=((d*.42+hx)/2+d*.12,hy*.5,(1.95+hz)/2-.1); tube([(d*.36,0,1.98),e,(hx*.97,hy*.95,hz)],[.2,.2,.3],mat(sleeve or robe,rough=.65,sss=.2,emit=emit)); hands and ball((hx*1.08,hy*1.08,hz+.03),.14,sk)
        ball((0,-.02,2.78),(.66,.62,.64),sk); ball((-.66,0,2.72),(.1,.09,.14),sk); ball((.66,0,2.72),(.1,.09,.14),sk)
        if face:
            for d in(-1,1): ball((d*.24,-.58,2.8),(.065,.05,.09),glaze(EYE)); ball((d*.24-.02,-.625,2.835),.02,mat("#fff",emit=3)); ball((d*.4,-.49,2.64),(.1,.05,.06),mat("#ff9a8c",sss=.4)); tube([(d*.15,-.6,2.96),(d*.25,-.59,2.99),(d*.34,-.55,2.95)],.018,hm,res=2)
            tube([(-.08,-.62,2.6),(0,-.635,2.57),(.08,-.62,2.6)],.016,mat("#c04a42"),res=2)
        if style: 
            h=ball((0,.1,2.9),(.7,.66,.62),hm)
            bm=bmesh.new(); bm.from_mesh(h.data); bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,-.32,.12),plane_no=(0,-.75,-.66),clear_outer=True); bm.to_mesh(h.data); bm.free(); m_=h.modifiers.new("s","SOLIDIFY"); m_.thickness=.08; m_.offset=1
            if style=="bun": ball((0,.08,3.6),(.24,.24,.22),hm); torus((0,.08,3.45),.16,.05,mat(belt))
            if style=="twin": [ball((d*.48,.05,3.42),(.24,.24,.24),hm) for d in(-1,1)]; [torus((d*.42,.05,3.27),.15,.045,mat("#e2453a"),(0,d*35,0)) for d in(-1,1)]
            if style=="lady": 
                [torus((d*.24,.12,3.55),.24,.1,hm,(90,0,d*20)) for d in(-1,1)]; ball((0,.1,3.45),(.3,.3,.25),hm); tube([(0,.5,3.0),(-.1,.75,2.0),(.1,.8,.9)],[.35,.3,.08],hm); [flower((d*.45,-.25,3.35),.16,mat("#ff8fb0"),mat("#ffd24a"),5,(70,0,d*30),15) for d in(-1,1)]; tube([(-.55,.1,3.5),(.55,.1,3.62)],.025,gold(),smooth=False)
        if beard: tube([(0,-.55,2.5),(0,-.68,2.1),(.02,-.6,1.5)],[.2,.17,.02],mat(beard,rough=.7)); [tube([(d*.05,-.62,2.65),(d*.3,-.64,2.55),(d*.36,-.62,2.25)],[.04,.035,.008],mat(beard)) for d in(-1,1)]
        if extra: extra()
    return g.place(loc,rot,s)
def text(t,loc,size,m,rot=(90,0,0),depth=.03):
    c=bpy.data.curves.new("t","FONT"); c.font=_font(); c.body=t; c.size=size*1.75; c.extrude=depth; c.bevel_depth=.006; c.align_x="CENTER"; c.align_y="CENTER"; o=link(bpy.data.objects.new("t",c)); o=to_mesh(o,m,False); o.location=loc; o.rotation_euler=rad(*rot); return o
def _font():
    return bpy.data.fonts.load("/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc")
def shot(key,samples=40,res=1.0):
    s=bpy.context.scene; s.cycles.samples=samples; s.render.resolution_percentage=int(100*res); s.render.filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)),"out",f"{key}.png")
    t=time.time(); bpy.ops.render.render(write_still=True); print("DONE",key,round(time.time()-t,1),flush=True)
