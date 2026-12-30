from kit import *
from kit import _obj
import kit
from nature import pine,petals_
FAM="nature"; ORDER="cloud sea fire peony crane sun".split()
def put(p,base,d,l,w=1): o=copy(p,base,None,(l*w,l,l)); o.rotation_mode="QUATERNION"; o.rotation_quaternion=Vector(d).to_track_quat("Y","Z"); return o
def cloud():
    sky([(0,"#cfe9f8"),(.5,"#a9d6f3"),(1,"#5fa8e0")],"#eaf6ff",.9); day(1100,warm="#fff6e6"); view(dof=.35,pitch=4,cz=2.85); W=mat("#ffffff",rough=1,sss=.6); P=mat("#fff1f4",rough=1,sss=.6)
    kit.cloud(0,.4,2.75,1.95,W,3,.62); kit.cloud(-1.0,.9,2.2,1.3,P,8); kit.cloud(1.1,.8,2.35,1.35,W,5)
    for i,(x,y,z,s) in enumerate(((-1.9,2.5,5.3,.95),(2.0,3,5.0,.8),(2.2,-.6,1.25,.75),(-2.2,-.4,1.0,.85),(.2,3.5,6.1,.7))): kit.cloud(x,y,z,s,W,i+11)
    for k,c in enumerate(("#ff7d7d","#ffb35c","#ffe06a","#8fd98a","#7fbdf5","#b59af0")): torus((.35,5.5,.6),4.1-.17*k,.09,mat(c,rough=.8,sss=.4,emit=.25,alpha=.8),(90,0,0),arc=180,seg=60)
    ground(mat("#a5d474",vary=.25),-1.4,.7,.3); [pine(x,y,-1.2+.1*y,s,"#5f9f6c") for x,y,s in((-2.2,3,.7),(-1.7,4,.6),(2.3,3.2,.75),(1.6,5,.6),(.4,5.5,.55))]
    b=mat("#5a6f8c"); [tube([(x-.22*s,-.5,z+.1*s),(x-.08*s,-.5,z+.13*s),(x,-.5,z),(x+.08*s,-.5,z+.13*s),(x+.22*s,-.5,z+.1*s)],[.004,.02*s,.02*s,.004],b,res=2) for x,z,s in((-.9,4.9,1.1),(-.3,5.2,1.0),(-1.4,4.5,.8))]
def sea():
    sky([(0,"#bfe6ee"),(.5,"#e6f7f6"),(1,"#7fc3ec")],"#f3fbfb",.9); day(1100); view(dof=.35,pitch=12,cz=2.6); kit.water(color="#2f9fc0",waves=.3,scale=1.1,z=0); w=mat("#3aa9c9",rough=.12,coat=.8,sss=.3); w2=mat("#5fc3d8",rough=.12,coat=.8,sss=.3); fo=mat("#ffffff",rough=.6,sss=.5,emit=.1)
    def wave(y,z,a,c,ph,f=1.1):
        P=[(-6+.2*i,z+a*math.sin(i*.2*f+ph)) for i in range(61)]; slab(P+[(6,-2),(-6,-2)],.5,c,(0,y,0),bevel=.12); 
        for x,h in P[::1]: ball((x,y-.18,h+.02),R.uniform(.06,.13)*(1+.6*max(0,math.sin(x*f+ph+1.2))),fo,seg=10) if math.sin((x+6)*f+ph)>.25 else None
    wave(5,.55,.28,w2,.4); wave(3.2,.45,.26,w,2.1); wave(-1.0,.18,.2,w2,3.3); wave(-2.4,-.1,.2,w,5.1)
    with made() as g: # whale
        b=mat("#3f6fb0",rough=.3,coat=.6,sss=.2); fuse([ball((0,0,1.0),(1.55,1.15,1.15)),ball((.9,.2,.95),(1.2,.85,.85)),tube([(1.6,.3,1.1),(2.3,.4,1.7),(2.5,.45,2.3)],[.6,.32,.18])],b,.05,9); ball((-.25,-.18,.72),(1.32,1.05,.8),mat("#f1f7fb",rough=.4,coat=.3)); [ball((2.5+d*.42,.45,2.5),(.5,.2,.13),b,(0,-d*28,0)) for d in(-1,1)]; ball((-.55,-1.08,1.2),(.12,.08,.15),glaze(EYE)); ball((-.59,-1.16,1.26),.04,mat("#fff",emit=3)); ball((-.85,-.98,.95),(.14,.05,.09),mat("#ffa7a0")); tube([(-.95,-1.0,.75),(-.6,-1.12,.68),(-.2,-1.14,.8)],.025,mat("#2a4a78")); ball((.55,-1.05,.55),(.45,.12,.2),b,(0,35,0))
        for d in(-1,0,1): tube([(-.1,.1,2.1),(-.1+d*.18,.1,2.8),(-.1+d*.6,.1,3.15),(-.1+d*.85,.1,2.75)],[.09,.1,.09,.02],mat("#dff5fb",rough=.1,coat=1,emit=.15))
        dr=mat("#eafaff",rough=.05,coat=1,emit=.2); [ball((-.1+R.uniform(-1.1,1.1),.1+R.uniform(-.3,.3),R.uniform(2.5,3.6)),R.uniform(.03,.08),dr,seg=12) for _ in range(18)]
    g.place((-.35,.9,.3),(0,0,-8),1.05); [ball((R.uniform(-2.2,1.8),-.25+R.uniform(-.2,.2),R.uniform(.25,.42)),R.uniform(.08,.17),fo,seg=10) for _ in range(40)]
    with made() as b_: fuse([ball((0,0,.12),(.8,.3,.24)),ball((.7,0,.3),(.25,.12,.12))],mat("#e2543a",rough=.4),.04,4); tube([(0,0,.2),(0,0,1.7)],.03,mat("#8a5a36"),smooth=False); slab([(.05,.35),(.8,.4),(.05,1.65)],.03,mat("#fff8e6",sss=.3)); slab([(-.05,.4),(-.5,.42),(-.05,1.4)],.03,mat("#ffd98a",sss=.3))
    b_.place((1.7,4.0,1.15),(0,6,0),.8); [kit.cloud(x,12,z,s,None,i) for i,(x,z,s) in enumerate(((-2.4,5.6,1.3),(2.5,6.0,1.2),(.2,6.6,.9)))]
    gm=mat("#ffffff",rough=.6); [tube([(x-.32*s,1,z+.12*s),(x-.12*s,1,z+.17*s),(x,1,z),(x+.12*s,1,z+.17*s),(x+.32*s,1,z+.12*s)],[.006,.035*s,.045*s,.035*s,.006],gm,res=2) for x,z,s in((1.0,4.9,1.1),(1.7,4.5,.9),(-1.6,4.6,.8))]
def flame(x,y,z,s,cs=("#ff5a1f","#ff9a24","#ffd84a"),seed=0):
    rr=random.Random(seed)
    for k,(c,f) in enumerate(zip(cs,(1,.68,.38))):
        m=mat(c,rough=.5,emit=1.0+.5*k,sss=.2)
        fuse([lathe([(.01,0),(.55*f*s,.15*s),(.72*f*s,.6*f*s),(.5*f*s,1.25*f*s),(.18*f*s,1.95*f*s),(.01,2.5*f*s)],None,(x,y-.42*k*s,z))]+[lathe([(.01,0),(.3*f*s,.2*s),(.24*f*s,.75*f*s),(.01,1.45*f*s)],None,(x+d*.48*f*s,y-.42*k*s,z+.1*s),(0,d*(14+rr.uniform(-4,8)),0)) for d in(-1,1)],m,.05*s if s>.6 else .03,8)
def fire():
    sky([(0,"#ffd7a8"),(.5,"#ffe9cd"),(1,"#f5a97e")],"#fff0dc",.75); day(800); view(dof=.45,pitch=9,cz=2.75); ground(mat("#cfa873",vary=.25,vscale=1.2),0,.08); grass(130,(-3,3),(1.5,7),0,(.25,.6),mat("#a9b45c",sss=.2)); [peak(x,y,h,w,mat(c,rough=1),x+3,1.1,.3) for x,y,h,w,c in((-4,18,4.4,6,"#e9b18c"),(4,20,5.6,7,"#dfa081"))]; mist(12,1.2,3.4,"#ffe6cc",.8)
    wd=mat("#7d4a28",color2="#5a3218",vscale=4,rough=.8,bump=.4,bscale=9)
    for a in range(0,360,45): q=math.radians(a+12); tube([(math.cos(q)*1.55,.6+math.sin(q)*1.3,.14),(math.cos(q)*.25,.6+math.sin(q)*.2,1.05)],[.17,.15],wd,smooth=False); 
    for i in range(14): a=i*.4488; o=ball((math.cos(a)*2.0,.6+math.sin(a)*1.55,.13),(.34,.28,.24),mat("#a7a29a",vary=.3,rough=.9),(0,0,R.uniform(0,180)),seg=16)
    flame(0,.6,.35,1.75); flame(-.62,.4,.25,.95,seed=2); flame(.66,.35,.25,1.0,seed=3); glow((0,-.3,1.8),90,"#ff9a3a",.4); em=ball((0,0,0),1,mat("#ffb03a",emit=5),seg=8); sprinkle(em,40,(-1.5,1.5),(-.4,1.2),(2.2,6.4),(.02,.05))
    for d,x in((-1,-2.45),(1,2.45)): tube([(x,-1.5,.15),(d*.95,-.55,2.1)],[.04,.03],mat("#8a5a36"),smooth=False); [ball((d*(.98+.17*k),-.6-.1*k,2.04-.27*k),(.17,.17,.15),mat(["#fff6ea","#f4cfa0","#fff6ea"][k],rough=.6,sss=.5)) for k in range(3)]
def peony():
    sky([(0,"#e6ecd2"),(.5,"#f8f5e8"),(1,"#c3dccb")],"#fbfaf0",.88); day(1000); view(dof=.45,pitch=8,cz=2.9); mist(8,2.5,6,"#f6f6e8",.6)
    def shade(c1,c2):
        m=bpy.data.materials.new("pk"); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=next(q for q in n if q.type=="BSDF_PRINCIPLED"); b.inputs["Roughness"].default_value=.55; b.inputs["Subsurface Weight"].default_value=.4; b.inputs["Subsurface Scale"].default_value=.2; tc=n.new("ShaderNodeTexCoord"); s=n.new("ShaderNodeSeparateXYZ"); r=n.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color=hexc(c1); r.color_ramp.elements[1].color=hexc(c2); r.color_ramp.elements[1].position=.95; l.new(tc.outputs["Object"],s.inputs[0]); l.new(s.outputs["Y"],r.inputs[0]); l.new(r.outputs[0],b.inputs["Base Color"]); return m
    def bloom(loc,s,rot,c1,c2):
        with made() as g:
            pm=shade(c1,c2)
            for L,(k,op,sz,w,cu) in enumerate(((9,8,1.0,.52,.3),(9,26,.95,.5,.34),(9,42,.86,.46,.38),(10,56,.76,.4,.4),(10,68,.64,.34,.42),(9,79,.52,.28,.4),(8,88,.4,.2,.3))):
                for i in range(k): p=petal(sz*R.uniform(.92,1.05),w,pm,cu,.8); p.rotation_euler=(math.radians(op+R.uniform(-5,5)),math.radians(R.uniform(-9,9)),6.283*(i+L*.5+R.uniform(-.08,.08))/k); p.location=(0,0,.04*L)
            [tube([(0,0,.1),(math.cos(a)*r,math.sin(a)*r,.42),(math.cos(a)*r*1.3,math.sin(a)*r*1.3,.56)],[.014,.014,.035],mat("#ffc83a",emit=.1),res=1) for a,r in((R.uniform(0,6.28),R.uniform(.03,.14)) for _ in range(26))]
        g.place(loc,rot,s)
    st=mat("#6f9a4c"); lf=mat("#4f8f4a",rough=.45,vary=.3,sss=.2,coat=.2)
    def stem(p): tube([p,(p[0]*.7,.7,(p[2])/2),(p[0]*.25,.8,-.4)],[.07,.09],st)
    for p,s,r,c in(((0,-.1,3.65),1.95,(58,0,4),("#ffe3ea","#f0568a")),((-1.5,.7,1.7),1.15,(52,-16,0),("#fff4f2","#ffa6bd")),((1.6,.6,1.85),1.2,(54,18,0),("#ffd9e4","#e8457c")),((1.75,1.2,5.3),.75,(62,12,0),("#fff4f2","#ffa6bd"))): stem(p); bloom(p,s,r,*c)
    for _ in range(46):
        a=R.uniform(0,6.28); o=petal(R.uniform(.9,1.5),.3,lf,.15,.55); o.location=(math.cos(a)*R.uniform(.5,1.9),R.uniform(.8,1.6),R.uniform(.2,4.4)); o.rotation_euler=rad(R.uniform(10,60),R.uniform(-30,30),R.uniform(0,360))
    with made() as b: # butterfly
        for d in(-1,1): slab([(0,0),(.55,.5),(.72,.15),(.45,-.05)],.02,mat("#ffc23a",sss=.4,emit=.1),(0,0,0),(0,0,d*38),(d,1,1),bevel=.006,round_=True); slab([(0,0),(.42,-.05),(.45,-.4),(.18,-.42)],.02,mat("#ff8a3a",sss=.4,emit=.1),(0,0,0),(0,0,d*38),(d,1,1),bevel=.006,round_=True)
        ball((0,0,0),(.05,.05,.26),mat("#3a2a20")); [tube([(0,0,.2),(d*.12,-.02,.42)],.012,mat("#3a2a20"),smooth=False) for d in(-1,1)]
    b.place((-1.55,-1.2,5.0),(10,-24,18),1.0); petals_(16,"#ffb7cc")
def crane():
    sky([(0,"#15254a"),(.5,"#2f4a86"),(1,"#0c1534")],"#8fa8e0",.4); night(950,"#eaf0ff",1300,"#ffc99a"); view(dof=.5,pitch=9,cz=2.85); stars(70); ball((-.75,26,7.2),2.2,mat("#fff4d6",emit=1.6)); ground(mat("#c9d6f2",rough=.8,sss=.4),0,.16); W=mat("#ffffff",rough=.6,sss=.4,emit=.05); K=mat("#1a1c2c",rough=.45,coat=.3); [peak(x,y,h,w,mat(c,rough=1),x+4,1.2,.4,z=-.3,snow=(mat("#aebce8",rough=1),.5)) for x,y,h,w,c in((-4,17,5.0,5,"#31457f"),(4.4,19,6.2,6,"#293a70"))]
    fw=petal(1,.17,W,.12,.5); fk=petal(1,.15,K,.12,.5)
    def bird(loc,s,rot,up):
        with made() as g:
            fuse([ball((0,.1,2.35),(.55,.85,.55)),ball((0,-.35,2.6),(.38,.45,.45)),tube([(0,-.45,2.75),(0,-.75,3.35),(0,-.55,3.95),(0,-.75,4.4)] if up else [(0,-.45,2.75),(0,-.95,3.1),(0,-.95,3.6),(0,-1.2,3.85)],[.32,.16,.12,.11])],W,.045,8); h=(0,-.78,4.48) if up else (0,-1.25,3.92)
            tube([(0,-.72,3.1),(0,-.72,3.5),(0,-.56,3.95),(0,-.72,4.35)] if up else [(0,-.8,2.95),(0,-1.0,3.25),(0,-.96,3.6),(0,-1.18,3.83)],[.03,.13,.135,.12],K); ball(h,(.2,.24,.2),W); ball((0,h[1]+.02,h[2]+.11),(.14,.17,.11),mat("#e2281c",rough=.6)); lathe([(.075,0),(.04,.35),(.005,.75)],mat("#d9c48a"),(0,h[1]-.18,h[2]),(98 if not up else 60,0,0)); [ball((d*.15,h[1]-.12,h[2]+.03),.04,glaze(EYE)) for d in(-1,1)]
            for i in range(11): a=R.uniform(-.5,.5); put(fk,(a*.7,.75,2.35),(a*.9,.9,-.75),.95,1.1)
            if up:
                for d in(-1,1):
                    for L,(n,l,p) in enumerate(((11,2.15,fk),(10,1.6,fw),(9,1.05,fw))):
                        for i in range(n): t=i/(n-1); a=math.radians(78-88*t); put(p if (L or t>.3) else fw,(d*(.3+.9*(1-t)*.7),.12-.05*L,2.7+.55*(1-t)),(d*math.cos(a),.12,math.sin(a)),l*(1-.25*t),1.05)
            else:
                for d in(-1,1):
                    for i in range(14): put(fw,(d*.42,-.35+.09*i,2.65-.02*i),(d*.12,1,-.35),.75,1.1)
            for d in(-1,1): tube([(d*.16,.15,1.95),(d*.18,.25,1.05),(d*.18,.12,.08)],[.06,.045,.04],K,smooth=False); [tube([(d*.18,.12,.06),(d*.18+q*.14,-.18,.04)],.025,K,smooth=False) for q in(-1,0,1)]
        g.place(loc,rot,s)
    bird((-.35,.2,0),1.06,(0,0,16),True); bird((1.65,-.35,0),.72,(0,0,-34),False); fw.hide_render=fk.hide_render=True
    rd=mat("#c9b98a",sss=.3); [tube([(x,y,0),(x+.1,y,1.3*h),(x+.35*h,y,2.2*h)],[.03,.02,.006],rd,res=2) for x,y,h in((R.choice([-1,1])*R.uniform(1.9,2.9),R.uniform(.6,4),R.uniform(.6,1.2)) for _ in range(34))]; f=ball((0,0,0),1,mat("#fff",emit=1.6),seg=8); sprinkle(f,90,(-3,3),(-3,6),(.1,6.6),(.015,.045)); motes(18,"#ffe0a8",8)
def sun():
    sky([(0,"#fff2c4"),(.5,"#ffdf92"),(1,"#f5a94a")],"#ffecc4",.88); lamp((-6,-8,10),1100,"#fff3da",3); lamp((6,8,8),900,"#ffd08a",4); view(dof=.4,pitch=5,cz=2.85); g=gold("#ffc23a",rough=.28); s=mat("#ffcf3f",rough=.35,coat=.6,sss=.3,emit=.45); o_=mat("#ff8a24",rough=.35,coat=.5,emit=.35)
    X,Y,Z=0,2.0,3.35; ball((X,Y,Z),1.62,s); torus((X,Y-.3,Z),1.68,.07,g,(90,0,0),seg=80); torus((X,Y+.2,Z),2.62,.045,g,(90,0,0),seg=100)
    for i in range(24):
        a=6.283*i/24; big=i%2==0; r0=1.78; r1=2.95 if big else 2.4; w=.17 if big else .12; P=[]
        for k in range(7): t=k/6; r=r0+(r1-r0)*t; b=a+(.1*math.sin(t*5) if big else 0); P.append((X+math.cos(b)*r,Y-.05,Z+math.sin(b)*r))
        tube(P,[w,w*.95,w*.75,.01],o_ if big else g)
    # the golden crow of the legend, standing before the disc
    K=mat("#7a1a12",rough=.35,coat=.6); f=petal(1,.24,K,.15,.55); fuse([ball((X,.25,Z-.15),(.42,.4,.55),rot=(0,14,0)),ball((X-.22,.1,Z+.52),(.26,.25,.25)),tube([(X-.05,.2,Z+.1),(X-.2,.12,Z+.45)],[.32,.24])],K,.035,7); lathe([(.09,0),(.05,.18),(.005,.36)],g,(X-.42,.0,Z+.5),(0,-96,0)); ball((X-.3,-.12,Z+.58),.05,mat("#ffe08a",emit=1.5))
    for d in(-1,1):
        for i in range(8): t=i/7; a=math.radians(75-95*t); put(f,(X+d*(.25+.12*(1-t)),.32,Z+.05+.15*(1-t)),(d*math.cos(a),.1,math.sin(a)),1.15*(1-.3*t))
    for i in range(7): put(f,(X+.1*(i-3)*.6+.15,.4,Z-.5),(.18*(i-3)+.2,.1,-1),.85)
    for q in(-1,0,1): tube([(X+q*.16,.15,Z-.55),(X+q*.24,.0,Z-.95),(X+q*.26-.05,-.05,Z-1.18)],[.05,.035],g); [tube([(X+q*.26-.05,-.05,Z-1.17),(X+q*.26-.05+u*.1,-.2,Z-1.24)],.02,g,smooth=False) for u in(-1,0,1)]
    f.hide_render=True; cm=mat("#fff5e0",rough=.95,sss=.5); [kit.cloud(x,y,z,k,cm,i) for i,(x,y,z,k) in enumerate(((-1.7,-.6,.75,1.35),(1.7,-.8,.6,1.4),(0,-1.2,-.05,1.6),(-2.3,3.5,5.7,.9),(2.4,3.6,5.3,.85),(.1,.4,1.1,1.2)))]; motes(46,"#fff0a8",5)
