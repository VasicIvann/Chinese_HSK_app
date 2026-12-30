from kit import *
from kit import _obj
FAM="nature"; ORDER="mountain water wind rain snow star bamboo moon lotus plum panda galaxy".split()
def pine(x,y,z,s,c="#4d7f5c",n=5,t="#6b4a38"):
    m=mat(c,vary=.3); cyl((x,y,z+.25*s),.07*s,.5*s,mat(t),seg=12,bevel=0)
    for k in range(n): r=(.75-.6*k/n)*s; lathe([(.01,.62*s),(r*.5,.25*s),(r,0),(r*.7,.02)],m,(x,y,z+(.4+k*.34)*s),flutes=8,fdepth=.09,seg=32)
def mountain():
    sky([(0,"#fbe9d2"),(.45,"#fde9cf"),(1,"#8fc0e6")],"#fff1df",.8); lamp((-9,-6,10),2600,"#ffe3bd",3,(0,8,3)); lamp((8,-4,6),500,"#a9cdf5",5); view(pitch=6,cz=2.9)
    s=mat("#ffffff",rough=.7,sss=.2)
    peak(0,10,8.2,5.6,mat("#7f9ec2",rough=1),3,1.25,.42,150,(s,.52)); peak(-5.2,16,7.4,6,mat("#9db7d6",rough=1),8,1.2,.4,110,(s,.6)); peak(5.4,17,7.9,6.2,mat("#a5bddb",rough=1),12,1.2,.4,110,(s,.58)); peak(0,30,10,13,mat("#c3d3e8",rough=1),2,1.1,.3,90,(s,.7),z=-1)
    ground(mat("#a9c47a",color2="#7fa765",vscale=1.3),-.1,.5,.4)
    for _ in range(34):
        x,y=R.uniform(-4,4),R.uniform(1,7)
        if abs(x)>.5 or y>4: pine(x,y,-.25,R.uniform(.5,.95),R.choice(["#4f8a63","#3f7a5c","#6b9c66"]))
    for i,(x,y,z,k) in enumerate(((-1.9,7,3.1,1.3),(2.0,7.5,2.6,1.4),(-2.6,8,5.7,.9),(2.5,9,5.4,.8))): cloud(x,y,z,k,None,i)
    mist(8,1.3,2.6,"#fff4e6",.75,40)
def water():
    sky([(0,"#8fd3e6"),(.5,"#d5f0f3"),(1,"#7cc3ea")],"#e8f8fb",.8); day(1000,warm="#ffffff"); view(pitch=10,cz=2.8)
    import kit; kit.water(color="#4fb3cf",waves=.35,scale=1.2,z=0); st=mat("#9aa7a4",vary=.35,bump=.6,bscale=5,vscale=2)
    def rock(x,y,z,s,k):
        o=ball((x,y,z),s,st)
        for p in o.data.vertices: p.co*=1+.38*noise.noise(p.co*1.4+Vector((k*3.1,0,0)))
        o.scale=(s[0],s[1],s[2]) if isinstance(s,tuple) else (s,)*3
    for i,(x,z,sx,sz) in enumerate(((-2.7,1.2,1.5,1.9),(-2.9,3.6,1.5,2.0),(-2.5,5.8,1.3,1.3),(2.7,1.0,1.5,1.7),(2.9,3.2,1.5,2.0),(2.55,5.5,1.35,1.6),(0,5.9,1.9,.5))): rock(x,2.2+.2*(i%3),z,(sx,1.3,sz),i)
    w=mat("#d9f3fb",rough=.15,sss=.4,coat=1); w2=mat("#ffffff",rough=.4,sss=.4,emit=.1)
    for i in range(70):
        x=-1.35+2.7*i/69; y=1.5+.12*math.sin(i*1.7); z0=5.95+.08*math.sin(i); tube([(x*.92,y+.9,z0),(x*.95,y+.15,z0-.15),(x,y-.05,z0-1.2),(x+.03*math.sin(i),y-.12,2.4),(x*1.06,y-.16,.05)],[.055,.045+.02*math.sin(i*2.1),.05],w if i%4 else w2,res=2)
    f=ball((0,0,0),1,w2,seg=12)
    for _ in range(240): a=R.uniform(0,3.14); r=R.uniform(0,1)**.5; copy(f,(math.cos(a)*1.75*r,1.1-math.sin(a)*.75*r+R.uniform(-.1,.2),R.uniform(0,.35)*(1.2-r)),None,R.uniform(.06,.2))
    f.hide_render=True
    for r in(1.9,2.4,3.0): torus((0,.6,.01),r,.018,w2).scale=(1,.55,1)
    for x,y,s in((-1.6,-1.0,.4),(1.75,-1.3,.45),(1.0,-2.1,.25),(-2.2,-1.9,.35)): rock(x,y,.03,(s*1.3,s,s*.55),x)
    dr=ball((0,0,0),1,mat("#e9fbff",rough=.02,coat=1,emit=.15),seg=16); sprinkle(dr,46,(-1.9,1.9),(-1.2,.9),(.3,2.2),(.02,.055),False)
    for s in(-1,1):
        for k in range(9): o=petal(1.0,.22,mat("#5fb04e",sss=.3),.4,.5); o.location=(s*(2.0+.07*k),.6-.1*k,1.9+.1*(k%3)); o.rotation_euler=rad(R.uniform(10,60),0,R.uniform(0,360))
    mist(.4,.7,1.8,"#ffffff",.35)
def wind():
    sky([(0,"#d8efe0"),(.5,"#e7f5ef"),(1,"#7fc4e8")],"#f3fbf6",.85); day(1000); view(dof=.4)
    ground(mat("#a9d174",vary=.25),0,.25,.3); b=petal(1,.05,mat("#8cc152",sss=.25),1.1,.45); b.hide_render=True
    for _ in range(700): c=copy(b,(R.uniform(-3.2,3.2),R.uniform(-1.5,8),0),(R.uniform(35,60),0,-90+R.uniform(-25,25)),R.uniform(.35,.85)); c.hide_render=False
    m=mat("#ffffff",emit=.55,rough=.8,alpha=.85)
    def swirl(x,y,z,s,f=1):
        p=[(-3.2,0),(-1.8,.12),(-.6,.0),(.4,-.05),(1.2,.15),(1.55,.65),(1.25,1.12),(.75,1.05),(.62,.65),(.9,.5)]; t=tube([(x+f*a*s,y+.1*math.sin(a*2),z+c*s) for a,c in p],[.015,.05,.075,.075,.07,.06,.045,.015],m,res=5); t.visible_shadow=False
    for a in((-.3,-1,3.9,1),(.5,-.5,2.4,.85),(-.9,.3,5.2,.7),(.9,.2,1.25,.6)): swirl(*a)
    swirl(.6,.6,5.6,.5,1)
    lf=[petal(1,.36,mat(c,rough=.5,sss=.4),.35,.6) for c in("#ff9a3d","#f2603a","#ffc83d","#8cc152")]
    for _ in range(54): t=R.random(); copy(R.choice(lf),(-2.7+5.4*t,R.uniform(-2.5,1.5),1+4.2*t*.7+R.uniform(-.9,1.4)),[R.uniform(0,360) for _ in "xyz"],R.uniform(.16,.34))
    for p in lf: p.hide_render=True
    for i in range(12): a=i*30; tube([(2.2,3,0),(2.3,3,1.5),(1.9,3,2.6)],.09,mat("#7a5538")) if i==0 else 0
    f=mat("#ff9fb6",sss=.4,rough=.7)
    for i in range(60): ball((1.5-abs(R.gauss(0,.9)),3+R.uniform(-.5,.5),2.9+R.gauss(0,.38)),R.uniform(.12,.28),f,seg=12)
    [cloud(x,9,z,s,None,i) for i,(x,z,s) in enumerate(((-2.4,6.1,1.1),(2.6,6.6,1.2)))]
def umbrella(x,y,z,s,c,rot,rib=16,g="#7a4a2a",c2=None,open_=1):
    with made() as q:
        o=lathe([(1.75,-.55),(1.45,-.25),(.95,.05),(.4,.28),(.02,.4)],mat(c,rough=.45,sss=.3,vary=.05),seg=rib*4,smooth=False,flutes=rib,fdepth=.025); 
        for i in range(rib): a=6.283*i/rib; tube([(math.cos(a)*r*1.02,math.sin(a)*r*1.02,h+.012) for r,h in((1.76,-.55),(1.45,-.25),(.95,.05),(.4,.28),(.02,.41))],.014,mat(c2 or g),res=1); tube([(math.cos(a)*1.5,math.sin(a)*1.5,-.32),(0,0,-.65)],.012,mat(g),smooth=False,res=1)
        torus((0,0,-.55),1.75,.02,mat(c2 or g)); tube([(0,0,.55),(0,0,-3.2)],.05,mat(g),smooth=False); ball((0,0,.5),(.09,.09,.14),mat(g)); torus((.18,0,-3.2),.18,.045,mat(g),(90,0,0),arc=190)
    q.place((x,y,z),rot,s); return q
def rain():
    sky([(0,"#c9dbe6"),(.5,"#dfeaf0"),(1,"#8aa9c4")],"#e9f1f6",.85); day(850,warm="#ffffff"); view(dof=.4); import kit; kit.water(color="#8fb4c6",waves=.1,z=0)
    cm=mat("#f1f5f9",rough=1,sss=.5); cd=mat("#b4c4d4",rough=1,sss=.5)
    for i,(x,y,z,s,m) in enumerate(((-1.3,1,5.7,1.35,cm),(1.4,1.4,5.95,1.4,cd),(.2,.3,6.2,1.3,cm),(-2.6,2.5,6.3,1.3,cd),(2.7,2.2,5.5,1.0,cm))): cloud(x,y,z,s,m,i+3)
    umbrella(0,.3,3.0,1.0,"#ee5a4a",(-14,10,0),c2="#fff0d8"); d=lathe([(.01,-.12),(.075,-.09),(.095,0),(.06,.12),(.01,.34)],mat("#dff3ff",rough=.03,coat=1,emit=.25)); d.hide_render=True
    for _ in range(170): 
        x,y,z=R.uniform(-2.8,2.8),R.uniform(-3,4),R.uniform(.1,5.4)
        if abs(x-.1)<1.7 and abs(y-.3)<1.6 and z<3.1: continue
        c=copy(d,(x,y,z),(0,0,0),R.uniform(.4,1.0)); c.hide_render=False
    rm=mat("#eef7fb",rough=.2,emit=.1)
    for _ in range(16): x,y,r=R.uniform(-2.6,2.6),R.uniform(-2,5),R.uniform(.12,.4); torus((x,y,.012),r,.014,rm,seg=32); torus((x,y,.012),r*.5,.012,rm,seg=24)
def snow(): import pilot; pilot.snow()
def starsh(r,q,d,m): return slab([((r if i%2==0 else r*q)*math.sin(i*math.pi/5),(r if i%2==0 else r*q)*math.cos(i*math.pi/5)) for i in range(10)],d,m,bevel=d*.45,round_=False)
def star():
    sky([(0,"#fde3c8"),(.45,"#f6d3e6"),(1,"#9aa8ea")],"#fbe6f0",.8); day(900); view(dof=.4)
    g=mat("#ffd23f",rough=.3,coat=.7,sss=.3,emit=.25)
    def st(x,y,z,s,r):
        o=starsh(1,.52,.42,g); a=o.modifiers.new("r","REMESH"); a.mode="VOXEL"; a.voxel_size=.035; a=o.modifiers.new("s","SMOOTH"); a.factor=.6; a.iterations=14; o.location=(x,y,z); o.rotation_euler=rad(0,r,R.uniform(-15,15)); o.scale=(s,)*3; o.data.shade_smooth()
    st(0,.2,3.2,1.95,8)
    for a in((-1.95,-.8,5.1,.5,-20),(1.95,-.6,5.4,.42,15),(2.05,-1.2,1.55,.5,30),(-2.0,-1,1.3,.42,-10),(-1.1,1.5,6.1,.28,0),(1.2,-1.5,.5,.26,12),(.4,1,6.2,.2,30)): st(*a)
    for x,z in((-1.3,5.5),(1.35,4.9),(1.5,2.2)):
        for k in range(3): tube([(x,-.6,z),(x+.0,-.6,z)],.01,g) if False else 0
    p=ball((0,0,0),1,mat("#fff6c9",emit=3),seg=10); sprinkle(p,70,(-2.7,2.7),(-1.5,6),(-.3,6.4),(.02,.055)); cm=mat("#fff4fb",rough=1,sss=.6)
    for i,(x,y,z,s) in enumerate(((-1.7,-.8,-.1,1.4),(1.6,-1,-.25,1.5),(0,.6,.1,1.5),(-2.6,2,2.6,.9),(2.7,2,3.9,.9))): cloud(x,y,z,s,cm,i)
    for x,z,l in((-1.95,5.55,1.4),(1.95,5.8,1.2)): tube([(x,-.7,z),(x,-.7,z+l)],.012,mat("#fff"),smooth=False)
def bamboo():
    import kit; sky([(0,"#e9f4cf"),(.5,"#f4f9df"),(1,"#b9e0b0")],"#f8fbe8",.9); lamp((-5,-8,10),1000,"#fff6dc",4); lamp((3,14,9),2600,"#f3ffcf",4,(0,0,2)); view(dof=.35)
    ground(mat("#b9d67d",vary=.3),0,.15); grass(260,(-3.2,3.2),(-1.5,8),0,(.2,.5))
    for i,(x,y,r) in enumerate(((-1.95,-.4,.24),(1.85,-.2,.26),(-.95,1.6,.19),(.75,2.0,.2),(2.7,2.5,.2),(-2.8,2.4,.19),(0,4.5,.17),(-1.8,5,.17),(1.6,5.5,.17),(-.7,8,.16),(2.7,8,.16),(-3.4,7,.16),(.9,9,.16))): kit.bamboo(x,y,8,r,R.uniform(-.03,.03),glaze(R.choice(["#8cc04c","#7ab545","#9ccc5c"]),vary=.2),16 if y<3 else 9,i+3,mat(R.choice(["#6fb33f","#5da63c"]),rough=.5,sss=.3))
    for x,h in((-.9,.75),(.35,.95),(.95,.55)): 
        for k in range(5): lathe([(.27-.03*k,0),(.23-.03*k,.3*h),(.05,.62*h)],mat(["#b98a52","#cfa364"][k%2],rough=.6),(x,-.9,.25*k*h),(R.uniform(-4,4),R.uniform(-4,4),0))
    mist(3.4,2,5,"#f8fde6",.35); mist(6.5,3,8,"#f8fde6",.5); sprinkle(petal(1,.13,mat("#8fc857",sss=.3),.2,.5),26,(-2.7,2.7),(-2,4),(.3,6.3),(.3,.5))
def moon():
    sky([(0,"#fbe3c4"),(.5,"#f0dbe9"),(1,"#8fa6dc")],"#f6e6ee",.8); day(850); view(dof=.35)
    m=ball((0,3,3.55),2.05,mat("#fff3c9",rough=.8,emit=.42,color2="#f3d98f",vscale=.8,bump=.35,bscale=1.6))
    for x,z,r in((-.7,4.3,.42),(.6,4.6,.26),(.8,3.2,.52),(-.45,2.75,.3),(.05,3.75,.24),(-1.2,3.5,.24)): 
        d=Vector((x,-math.sqrt(max(.1,2.05**2-x*x-(z-3.55)**2)),z-3.55)).normalized(); o=ball(tuple(Vector((0,3,3.55))+d*2.045),(r,r,.05),mat("#efd28a",rough=.9,emit=.3)); o.rotation_mode="QUATERNION"; o.rotation_quaternion=d.to_track_quat("Z","X")
    cm=mat("#ffffff",rough=1,sss=.6)
    for i,(x,y,z,s) in enumerate(((-1.8,.8,1.7,1.25),(1.75,.6,2.1,1.1),(.1,.2,.6,1.5),(-2.3,-.6,.2,1.3),(2.2,-.7,.3,1.4),(-2.4,5,5.8,.9),(2.4,5,5.7,.8))): cloud(x,y,z,s,cm,i)
    br=[]; branch((-3.2,-.6,6.3),(1,0,-.25),2.9,.1,mat("#7a5943"),3,br,.28)
    for p in br: flower((p.x,p.y-.05,p.z),R.uniform(.13,.2),mat("#ffc857",sss=.3),mat("#ff9a1f"),4,(R.uniform(50,90),0,R.uniform(0,90)))
    sprinkle(ball((0,0,0),1,mat("#fffbe0",emit=3),seg=8),46,(-2.8,2.8),(4,8),(.5,6.6),(.02,.05))
def lotus():
    sky([(0,"#bfe3dd"),(.5,"#e6f3ee"),(1,"#bcd6f0")],"#f3f9fb",.85); day(1050); view(dof=.45,pitch=17,cz=2.2,height=6.6); import kit; kit.water(color="#6fb3b8",waves=.1,z=0)
    lm=mat("#4f9f63",rough=.45,vary=.25,sss=.2,coat=.2)
    def leaf(x,y,s,z=.05,rot=(0,0,0)):
        with made() as g:
            v=[(0,0,-.12)]; N=60
            for r in(.35,.7,1.0):
                for i in range(N): a=math.radians(12+336*i/(N-1)); v.append((math.cos(a)*r,math.sin(a)*r,.02*math.sin(a*9)*r+.1*r**3))
            f=[(0,1+i,2+i) for i in range(N-1)]
            for k in range(2):
                for i in range(N-1): b=1+k*N+i; f.append((b,b+N,b+N+1,b+1))
            me=bpy.data.meshes.new("l"); me.from_pydata(v,[],f); me.update(); o=_obj(me,lm); a=o.modifiers.new("s","SOLIDIFY"); a.thickness=.03
            for i in range(11): a=math.radians(20+320*i/10); tube([(0,0,-.08),(math.cos(a)*.5,math.sin(a)*.5,.0),(math.cos(a)*.95,math.sin(a)*.95,.1)],[.022,.008],mat("#8ccf8f"),res=1)
        g.place((x,y,z),(rot[0],rot[1],R.uniform(0,360) if rot==(0,0,0) else rot[2]),s)
    for x,y,s in((-1.7,-.8,1.05),(1.9,-1.1,.95),(-2.1,1.9,1.2),(2.2,1.7,1.25),(.1,3.2,1.2),(-.2,-2.2,.7),(3,4.2,1.2),(-3,4.6,1.2)): leaf(x,y,s)
    def bloom(x,y,z,s,op=1):
        with made() as g:
            pm=mat("#ff9dbb",rough=.5,sss=.6,grad=None); pm=bpy.data.materials.new("pk"); pm.use_nodes=True; n=pm.node_tree.nodes; l=pm.node_tree.links; b=next(q for q in n if q.type=="BSDF_PRINCIPLED"); b.inputs["Roughness"].default_value=.5; b.inputs["Subsurface Weight"].default_value=.4; b.inputs["Subsurface Scale"].default_value=.2
            tc=n.new("ShaderNodeTexCoord"); sp=n.new("ShaderNodeSeparateXYZ"); r=n.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color=hexc("#fff4ee"); r.color_ramp.elements[1].color=hexc("#ff6f9f"); r.color_ramp.elements[0].position=.25; l.new(tc.outputs["Object"],sp.inputs[0]); l.new(sp.outputs["Y"],r.inputs[0]); l.new(r.outputs[0],b.inputs["Base Color"])
            for L,(k,o_,sz,c) in enumerate(((9,14,1.0,.35),(9,34,.95,.4),(8,55,.86,.35),(6,74,.72,.25))):
                for i in range(k): p=petal(sz,.3,pm,c,.62); p.rotation_euler=(math.radians(o_*op),0,2*math.pi*(i+L*.5)/k); p.location=(0,0,.06*L)
            lathe([(.05,.1),(.16,.3),(.24,.44),(.22,.47),(.01,.47)],mat("#ffd84d",sss=.3)); [ball((math.cos(a)*.13,math.sin(a)*.13,.48),.03,mat("#8fae3a"),seg=8) for a in (0,1.05,2.1,3.14,4.2,5.2)]
            for i in range(26): a=i*.4833*1.0; tube([(math.cos(a)*.18,math.sin(a)*.18,.15),(math.cos(a)*.36,math.sin(a)*.36,.42)],[.014,.028],mat("#ffc83a"),res=1)
            tube([(0,0,0),(.05,0,-z/s)],.05,mat("#5fae5f"),smooth=False)
        g.place((x,y,z),(12,0,0),s)
    bloom(0,.1,1.85,2.0); bloom(-1.75,1.6,3.6,1.0,1.1); bloom(1.95,1.0,3.35,.85,1.35)
    lathe([(.01,0),(.2,.12),(.24,.4),(.1,.75),(.01,.9)],mat("#ff8fb3",sss=.5),(1.55,-.6,1.25)); tube([(1.55,-.6,0),(1.55,-.6,1.3)],.035,mat("#5fae5f"),smooth=False)
    for s in(-1,1): 
        for k in range(1): pass
    d=(-.9,-1.6,1.9); b=glaze("#2f9fc4",metal=.3); tube([d,(d[0]-.55,d[1]+.1,d[2]+.18)],[.05,.03],b); ball((d[0]+.06,d[1],d[2]),.09,b); [slab([(0,0),(.1,.5),(.0,.62),(-.12,.5)],.012,mat("#dff6ff",rough=.05,alpha=.7,coat=1),(d[0]-.12-.1*k,d[1],d[2]+.03),(s_*62,0,-10+20*k),1,.004,True) for k in(0,1) for s_ in(-1,1)]
    petals_(18)
def petals_(n,c="#ffa8c2"): p=petal(1,.42,mat(c,rough=.7,sss=.5),.3); sprinkle(p,n,(-2.8,2.8),(-3,4),(.1,6.4),(.12,.22))
def plum():
    sky([(0,"#e6eefa"),(.5,"#f3f6fd"),(1,"#c2d4ee")],"#f8fafe",.9); day(950); view(dof=.35); bk=mat("#5d4336",vary=.35,bump=.7,bscale=7); sn=mat("#ffffff",sss=.4,rough=.8)
    R.seed(11); t=[]; branch((-2.9,.4,-.6),(.55,0,1),4.6,.3,bk,4,t,.24); branch((3.1,1.2,6.0),(-1,0,-.35),3.2,.16,bk,3,t,.26); branch((3.0,.9,.7),(-.8,0,.45),2.4,.12,bk,3,t,.26)
    pm=[mat(c,rough=.6,sss=.5) for c in("#ff7f9f","#ffa3ba","#f45f86")]; yc=mat("#ffd24a")
    pr=[flower((0,50+k,0),1,pm[k],yc,5,(0,0,0),16,.48,1,.75) for k in range(3)]
    import kit
    n=0; R.shuffle(t)
    for p in t:
        if R.random()<.88: flower((p.x+R.uniform(-.12,.12),p.y-R.uniform(.05,.3),p.z+R.uniform(-.1,.1)),R.uniform(.17,.32),R.choice(pm),yc,5,(R.uniform(50,100),0,R.uniform(-40,40)),18,.48,1,.75); n+=1
        elif R.random()<.7: ball((p.x,p.y-.08,p.z+.05),R.uniform(.05,.09),pm[2],seg=12)
        if n>140: break
    petals_(34); sprinkle(ball((0,0,0),1,sn,seg=8),70,(-3,3),(-3,6),(-.5,6.6),(.02,.05)); torus((.2,18,3.6),.01,.01,sn); ball((.9,26,4.4),2.9,mat("#fffaf0",emit=1.0))
def panda(): import pilot; pilot.panda()
def galaxy():
    sky([(0,"#160b3d"),(.5,"#1c1457"),(1,"#050a28")],"#5a55c0",.3); night(420,"#b9c4ff",700,"#ff9adf"); view(dof=.5)
    cs=["#ffffff","#ffe9b0","#9ad4ff","#ff9ff0","#b6a4ff"]; P=[ball((0,0,0),1,mat(c,emit=7 if i else 9),seg=8) for i,c in enumerate(cs)]
    for i in range(1500):
        t=R.random(); x=-2.9+5.8*t; c=.2+5.9*t+.5*math.sin(t*6.3); w=R.gauss(0,.42+.2*math.sin(t*3.14)); copy(R.choice(P),(x-w*.6,2+R.uniform(-2.5,3),c+w*1.0),None,(R.random()**5*.07+.012))
    for i in range(260): copy(R.choice(P[:3]),(R.uniform(-3.5,3.5),R.uniform(3,8),R.uniform(-1,7)),None,R.uniform(.008,.03))
    for p in P: p.hide_render=True
    for i in range(24): 
        t=i/23; c="#7a4fe0" if i%3 else "#e06ad0"; m=mat(c if i%2 else "#4f8fe8",rough=1,emit=.5,alpha=.16); o=ball((-2.9+5.8*t+R.uniform(-.3,.3),5+R.uniform(0,1),.2+5.9*t+.5*math.sin(t*6.3)+R.uniform(-.3,.3)),(1.0,.4,.75),m,(0,-45,0)); o.visible_shadow=False
    hm=mat("#151047",rough=1); [peak(x,y,h,w,mat(c,rough=1),k,rough=.4,z=-.9) for k,(x,y,h,w,c) in enumerate(((-2.5,5,3.2,3.6,"#2a1f73"),(2.4,6,3.6,4,"#2f2580"),(0,3.5,1.6,3.6,"#1b1558")))]
    import kit; kit.water(color="#241a6b",waves=.06,z=-.05)
    w=mat("#3a1d1a"); fuse([ball((0,-1.2,.12),(1.0,.3,.2))],w,.04,4); box((0,-1.2,.32),(1.6,.42,.08),mat("#6b3a22"),bevel=.03); 
    for s,c,h in((-1,"#5fb4ff","#14102e"),(1,"#ff7fb0","#14102e")): lathe([(.24,0),(.16,.35),(.08,.5)],mat(c,emit=.3),(s*.28,-1.2,.34)); ball((s*.24,-1.2,.96),.15,mat("#ffd9bf",emit=.15)); ball((s*.25,-1.13,1.02),.16,mat(h)); ball((s*.25,-1.1,1.2),.07,mat(h))
    glow((0,-1.7,1.2),30,"#ffcf8a",.1); lx=ball((.95,-1.25,.75),.1,mat("#ffb84a",emit=8)); tube([(.95,-1.25,.3),(.95,-1.25,.65)],.015,w,smooth=False)
    for i in range(3): x,z=(-1.6+1.5*i,5.9-.8*i); tube([(x,1,z),(x-.9,1,z+.5)],[.03,.002],mat("#ffffff",emit=6),smooth=False)
