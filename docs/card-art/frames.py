"""Frames of the upgraded cards: bronze (level 2), silver (3), gold (4), imperial (5).
Seen from the front, without perspective, on a transparent background. The card is 5 x 7; the picture leaves
a margin of 0.35 around it (7 % of the width of the card) for the ornaments that stand out."""
import sys
from kit import *
from kit import _obj
W,H,M=2.5,3.5,.35
P=lambda x,z,y=0:(x,y,z)
def stage(tint,key=1.0):
    s=bpy.context.scene; s.render.film_transparent=True; s.render.resolution_x=627; s.render.resolution_y=847; s.render.image_settings.color_mode="RGBA"; s.view_settings.exposure=.1
    c=s.camera; c.data.type="ORTHO"; c.data.sensor_fit="VERTICAL"; c.data.ortho_scale=2*(H+M); c.location=(0,-20,0); c.rotation_euler=(math.pi/2,0,0); c.data.dof.use_dof=False
    # polished metal shows what surrounds it: a bright sky above, a darker ground
    w=bpy.data.worlds.new("w"); s.world=w; w.use_nodes=True; n=w.node_tree.nodes; l=w.node_tree.links; bg=n["Background"]; tc=n.new("ShaderNodeTexCoord"); sp=n.new("ShaderNodeSeparateXYZ"); r=n.new("ShaderNodeValToRGB"); mr=n.new("ShaderNodeMapRange"); mr.inputs[1].default_value=-1
    l.new(tc.outputs["Generated"],sp.inputs[0]); l.new(sp.outputs[2],mr.inputs[0]); l.new(mr.outputs[0],r.inputs[0]); l.new(r.outputs[0],bg.inputs[0]); e=r.color_ramp.elements; e[0].position=.2; e[0].color=hexc(tint[0]); e[1].position=.8; e[1].color=hexc(tint[1]); m=e.new(.5); m.color=hexc(tint[2]); bg.inputs[1].default_value=.9*key
    for p,pw,sz in(((-7,-9,8),900,3),((8,-8,-3),350,3),((0,-12,0),260,6),((5,-6,9),500,2)): lamp(p,pw*key,"#fffaf0",sz,(0,0,0))
def path(inset,r,n=10):
    """Points and outward normals of the rounded rectangle, all the way round."""
    a,b=W-inset-r,H-inset-r; out=[]
    for cx,cz,a0 in((a,b,0),(-a,b,90),(-a,-b,180),(a,-b,270)):
        for i in range(n+1): t=math.radians(a0+90*i/n); out.append(((cx+r*math.cos(t),cz+r*math.sin(t)),(math.cos(t),math.sin(t))))
    return out
def ring(prof,m,inset=.12,r=.24,n=12):
    """A moulding: prof = [(outwards, towards us)] swept round the card."""
    pr=spline(prof,4) if len(prof)>3 else prof; q=path(inset,r,n); v=[];f=[]; k=len(pr)
    for (x,z),(nx,nz) in q:
        for o,h in pr: v.append((x+nx*o,-h,z+nz*o))
    N=len(q)
    for i in range(N):
        for j in range(k-1): f.append((i*k+j,((i+1)%N)*k+j,((i+1)%N)*k+j+1,i*k+j+1))
    me=bpy.data.meshes.new("r"); me.from_pydata(v,[],f); me.update(); o=_obj(me,m); b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free(); return smooth_angle(o,50)
def bead(off,r,m,inset=.12,rr=.24,h=.06): return ring([(off+r*math.cos(t),h+r*math.sin(t)) for t in [i*math.pi/4 for i in range(9)]],m,inset,rr)
def flat(a,b,h,m): return ring([(a,h),(b,h)],m)
def along(step,make,x0=.62,gap=0,y=-.08,inset=.12):
    """Repeats an ornament on the four sides, away from the corners and, when asked, from the middle."""
    with made() as g: make()
    L=W-x0; n=round(2*L/step); 
    for i in range(n):
        x=-L+(i+.5)*2*L/n
        for s in(1,-1):
            if abs(x)>gap: g.k=clone(g,(x,y,s*(H-inset)),(0,0 if s>0 else 180,0))
    L=H-x0; n=round(2*L/step)
    for i in range(n):
        z=-L+(i+.5)*2*L/n
        for s in(1,-1):
            if abs(z)>gap*.0: clone(g,(s*(W-inset),y,z),(0,90 if s>0 else -90,0))
    for o in g.objs: o.hide_render=True
def curl(s,m,d=1,turns=1.15,r=.05,n=16):
    """One volute of a cloud head."""
    pts=[(0,0,-.55),(d*.05,0,-.25)]; 
    for i in range(n+1): t=i/n; a=math.radians(180-360*turns*t if d>0 else 360*turns*t); q=.3*(1-.72*t); pts.append((d*.33+q*math.cos(a),-.03*t,.02+q*math.sin(a)))
    return tube([(x*s,y,z*s) for x,y,z in pts],[r*s*1.9,r*s*2.3,r*s*2.0,r*s*1.6,r*s*1.5],m)
def ruyi(s,m,gem=None,gm=None):
    """Cloud head, 如意: two volutes and a bud."""
    curl(s,m,1); curl(s,m,-1); lathe([(.01,-.12),(.13,-.02),(.15,.1),(.07,.28),(.005,.42)],m,(0,-.02,.18*s),scale=s,seg=24)
    if gem: jewel((0,-.1*s,-.12*s),.17*s,gem,gm or m)
def jewel(p,r,c,m,rx=1): 
    ball(p,(r*rx,r*.75,r),c,seg=28); torus((p[0],p[1]+.01,p[2]),r*1.12,r*.2,m,(90,0,0),seg=36).scale=(rx,1,1)
def corners(make,out=.12,y=-.1):
    with made() as g: make()
    for sx,sz,a in((1,1,45),(-1,1,-45),(1,-1,135),(-1,-1,-135)): clone(g,(sx*(W-out),y,sz*(H-out)),(0,a,0))
    for o in g.objs: o.hide_render=True
def meander(m,s=.16,r=.013): # 回纹
    p=[(-.5,-.42),(-.5,.42),(.36,.42),(.36,-.2),(-.18,-.2),(-.18,.14),(.1,.14)]
    tube([(x*s,0,z*s) for x,z in p],r,m,smooth=False,res=3); tube([(-.5*s,0,-.42*s),(.62*s,0,-.42*s)],r,m,smooth=False,res=3)
def bronze():
    stage(("#5a3a2a","#fff0e0","#c9a48c")); b=mat("#c9743c",metal=1,rough=.3,vary=.14,vscale=2.2); d=mat("#8a4522",metal=1,rough=.42); l=mat("#eba06a",metal=1,rough=.2)
    ring([(-.1,.0),(-.09,.07),(-.02,.1),(.05,.1),(.12,.07),(.13,0)],b); bead(-.075,.026,l,h=.09); bead(.1,.026,l,h=.08); along(.19,lambda:ball((0,0,0),(.026,.03,.026),l,seg=12),y=-.1,inset=.11)
    def c(): slab([(-.34,-.34),(-.34,-.12),(-.12,.1),(.12,.1),(.34,-.12),(.34,-.34),(.2,-.3),(0,-.16),(-.2,-.3)],.09,b,(0,-.05,-.02),bevel=.025,round_=False); ball((0,-.12,-.06),(.085,.07,.085),l,seg=20); torus((0,-.1,-.06),.11,.018,d,(90,0,0),seg=30)
    corners(c,.2)
def silver():
    stage(("#3a4358","#ffffff","#b9c6da")); b=mat("#d5dbe6",metal=1,rough=.22,vary=.08,vscale=2.2); d=mat("#5f6d8c",metal=1,rough=.45); l=mat("#f6f9ff",metal=1,rough=.12); g=glaze("#3f7fe0",rough=.05,coat=1,emit=.06)
    ring([(-.14,.0),(-.13,.05),(.13,.05),(.15,0)],d); ring([(-.15,0),(-.145,.09),(-.115,.115),(-.085,.09),(-.08,.04)],b); ring([(.075,.04),(.08,.09),(.115,.12),(.15,.09),(.16,0)],b); along(.2,lambda:meander(l,.15,.0125),x0=.6,y=-.075)
    corners(lambda:ruyi(.52,b,g,l),.2,-.12)
    def m(): slab([(-.2,0),(0,.13),(.2,0),(0,-.13)],.08,b,bevel=.025); jewel((0,-.07,0),.055,g,l)
    with made() as q: m()
    for p,a in(((0,-.13,H-.12),0),((0,-.13,-H+.12),0),((W-.12,-.13,0),90),((-W+.12,-.13,0),90)): clone(q,p,(0,a,0))
    for o in q.objs: o.hide_render=True
def golden():
    stage(("#6a3a10","#fffbe8","#e0b468"),1.05); b=mat("#f5b52e",metal=1,rough=.2,vary=.08,vscale=2.2); d=mat("#a8620f",metal=1,rough=.42); l=mat("#ffe08a",metal=1,rough=.13); g=glaze("#d3182a",rough=.05,coat=1,emit=.08)
    ring([(-.15,.0),(-.14,.05),(.13,.05),(.15,0)],d); ring([(-.17,0),(-.165,.1),(-.125,.135),(-.09,.1),(-.08,.04)],b); ring([(.07,.04),(.08,.1),(.125,.14),(.165,.1),(.18,0)],b); along(.2,lambda:meander(l,.15,.0135),x0=.72,gap=.42,y=-.075)
    def c():
        ruyi(.66,b,g,l); [tube([(s*.1,0,-.2),(s*.42,-.02,-.34),(s*.62,0,-.66),(s*.55,-.02,-.86),(s*.44,-.03,-.76)],[.05,.05,.04,.03,.018],b) for s in(-1,1)]; [ball((s*.5,-.03,-.45),.035,l,seg=12) for s in(-1,1)]
    corners(c,.2,-.13)
    def crest(): # lotus with a ruby
        for i,a in enumerate((-78,-52,-26,26,52,78,0)): p=slab([(0,0),(.075,.1),(.07,.22),(0,.34),(-.07,.22),(-.075,.1)],.06,b if i%2 else l,(0,-.012*(3-abs(a)/30),0),(0,a,0),1.0,bevel=.022,round_=True)
        jewel((0,-.1,.02),.085,g,l); [curlv(s) for s in(-1,1)]
    def curlv(s): tube([(s*.1,0,-.02),(s*.32,-.02,.03),(s*.5,-.02,.0),(s*.56,-.03,-.06),(s*.48,-.03,-.08)],[.04,.035,.028,.02,.012],b)
    with made() as q: crest()
    clone(q,(0,-.13,H-.12),scale=1.0); clone(q,(0,-.13,-H+.12),(0,180,0),1.0)
    for o in q.objs: o.hide_render=True
    with made() as q: slab([(-.24,0),(0,.13),(.24,0),(0,-.13)],.08,b,bevel=.025); jewel((0,-.07,0),.06,g,l)
    [clone(q,(s*(W-.12),-.14,0),(0,90,0)) for s in(-1,1)]
    for o in q.objs: o.hide_render=True
def imperial():
    stage(("#5a1a10","#fffbe8","#e6b468"),1.05); b=mat("#f5b52e",metal=1,rough=.18,vary=.08,vscale=2.2); l=mat("#ffe594",metal=1,rough=.12); red=glaze("#c4141f",rough=.12,coat=1); j=glaze("#1fae7a",rough=.06,coat=1,emit=.08,sss=.3); pe=mat("#fff6dc",rough=.12,coat=1,sss=.4,emit=.5); fl=glaze("#ff5a2a",rough=.2,emit=.3)
    ring([(-.16,.0),(-.15,.05),(.14,.05),(.16,0)],red); ring([(-.19,0),(-.185,.1),(-.145,.14),(-.11,.1),(-.1,.04)],b); ring([(.09,.04),(.1,.1),(.145,.15),(.19,.1),(.2,0)],b)
    def cl(): tube([(-.12,0,-.03),(-.02,0,-.035),(.09,0,-.03),(.11,0,.03),(.05,0,.045),(.03,0,.005)],[.012,.016,.017,.015,.013,.01],l,res=3); tube([(-.03,0,-.03),(-.07,0,.02),(-.03,0,.05),(.0,0,.02)],[.014,.014,.012,.009],l,res=3)
    along(.3,cl,x0=.8,gap=1.3,y=-.08)
    def c(): 
        ruyi(.62,b,j,l); [tube([(s*.1,0,-.2),(s*.42,-.02,-.34),(s*.62,0,-.66),(s*.55,-.02,-.86),(s*.44,-.03,-.76)],[.05,.05,.04,.03,.018],b) for s in(-1,1)]
    corners(c,.2,-.14)
    # two dragons and the flaming pearl
    def dragon():
        body=[(1.3,0,.1),(1.2,-.05,.2),(1.06,-.05,.13),(.95,-.05,-.03),(.78,-.07,-.03),(.6,-.09,.1)]; sp=spline(body,8); n=len(sp)
        tube(sp,[.02,.06,.085,.095,.1,.1,.095],b)
        for i in range(3,n-3,2): p=sp[i]; q=sp[i+1]; a=math.degrees(math.atan2(q[2]-p[2],q[0]-p[0])); slab([(-.035,0),(.035,0),(.03,.085)],.03,fl,(p[0],p[1]-.0,p[2]+.075),(0,-a+0,0),bevel=.006)
        for i in range(2,n-2,1): p=sp[i]; torus((p[0],p[1]-.005,p[2]),.001,.001,l)
        [tube([(x,-.06,z),(x+.05,-.12,z-.12),(x-.05,-.13,z-.17)],[.035,.03,.012],b) for x,z in((1.05,.08),(.8,-.05))]
        h=(.5,-.13,.13) # head, seen from the side, looking at the pearl
        fuse([ball((h[0],h[1],h[2]),(.13,.1,.11)),ball((h[0]-.13,h[1],h[2]-.02),(.12,.07,.055)),ball((h[0]-.22,h[1],h[2]+.0),(.045,.055,.045)),ball((h[0]-.1,h[1],h[2]-.1),(.1,.05,.03),rot=(0,-18,0))],b,.012,3)
        ball((h[0]-.05,h[1]-.085,h[2]+.045),.032,mat("#fff",emit=.3),seg=14); ball((h[0]-.06,h[1]-.112,h[2]+.045),.016,glaze(EYE),seg=10); tube([(h[0]+.02,h[1]-.03,h[2]+.08),(h[0]+.13,h[1]-.03,h[2]+.17),(h[0]+.25,h[1]-.03,h[2]+.17)],[.024,.018,.005],l); tube([(h[0]+.11,h[1]-.03,h[2]+.15),(h[0]+.16,h[1]-.03,h[2]+.235)],[.014,.004],l,smooth=False)
        [tube([(h[0]+.06,h[1]-.02-.01*i,h[2]-.04+.045*i),(h[0]+.17,h[1]-.04,h[2]-.08+.05*i),(h[0]+.28,h[1]-.02,h[2]-.03+.05*i)],[.032,.024,.004],fl) for i in range(3)]; tube([(h[0]-.22,h[1]-.05,h[2]-.02),(h[0]-.27,h[1]-.07,h[2]-.12),(h[0]-.2,h[1]-.07,h[2]-.2)],[.012,.009,.003],l)
    with made() as g: dragon()
    clone(g,(0,-.14,H-.21),(0,0,0),1.42); clone(g,(0,-.14,H-.21),(0,0,0),(-1.42,1.42,1.42))
    for o in g.objs: o.hide_render=True
    ball((0,-.3,H-.02),.17,pe); torus((0,-.28,H-.02),.19,.022,l,(90,0,0),seg=36); [tube([(math.cos(math.radians(a))*.18,-.24,H-.02+math.sin(math.radians(a))*.18),(math.cos(math.radians(a+12))*.26,-.24,H-.02+math.sin(math.radians(a+12))*.26),(math.cos(math.radians(a+2))*.35,-.24,H-.02+math.sin(math.radians(a+2))*.35)],[.034,.026,.003],fl) for a in range(30,151,24)]
    # waves and a lotus at the foot
    for k in range(3):
        for i in range(-5+k,6-k): x=i*.29+0; [torus((x,-.12-.03*k,-H+.0+.105*k),q*1.28,.016,[l,j,l][n_],(90,0,0),arc=180,seg=20) for n_,q in enumerate((.115,.08,.045))]
    for i,a in enumerate((-70,-46,-23,23,46,70,0)): slab([(0,0),(.07,.09),(.065,.2),(0,.31),(-.065,.2),(-.07,.09)],.06,[red,b][i%2] if a else l,(0,-.24-.012*(3-abs(a)/30),-H+.04),(0,a,0),1.35,bevel=.02,round_=True)
    jewel((0,-.36,-H+.08),.1,j,l)
    with made() as q: slab([(-.3,0),(0,.15),(.3,0),(0,-.15)],.08,b,bevel=.025); jewel((0,-.08,0),.075,j,l); [ball((s*.36,-.03,0),.035,l,seg=14) for s in(-1,1)]
    [clone(q,(s*(W-.12),-.14,0),(0,90,0)) for s in(-1,1)]
    for o in q.objs: o.hide_render=True
ALL={"2":bronze,"3":silver,"4":golden,"5":imperial}
if __name__=="__main__":
    for k in sys.argv[2:] or ALL:
        reset(1); ALL[k](); s=bpy.context.scene; s.cycles.samples=20 if sys.argv[1]=="d" else 96; s.cycles.max_bounces=5; s.render.filepath=os.path.abspath(f"out/frame-{k}.png"); bpy.ops.render.render(write_still=True); print("DONE",k)
