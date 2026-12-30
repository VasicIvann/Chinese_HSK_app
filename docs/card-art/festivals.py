from kit import *
from food import dish,steam
FAM="festivals"; ORDER="redenvelope lantern firecracker couplet luck happiness newyear midautumn dragonboat liondance qixi nian".split()
def redsky(): sky([(0,"#ffd9c2"),(.5,"#ffeedd"),(1,"#ffc9b0")],"#fff3e8",.9); day(1050); view(dof=.45)
def confetti(n=60,xr=(-2.8,2.8),yr=(-3,4),zr=(0,6.6)):
    for c in("#ffc83d","#e2301c","#ffb0a0"): sprinkle(slab([(-.1,-.05),(.1,-.05),(.1,.05),(-.1,.05)],.008,mat(c,metal=.4 if c=="#ffc83d" else 0,rough=.35),bevel=.001),n//3,xr,yr,zr,(.6,1.3))
def env(loc,rot,s,t="福"):
    r=mat("#e02a1e",rough=.5,coat=.3,sss=.1); g=gold()
    with made() as q:
        box((0,0,0),(1.7,.1,2.7),r,bevel=.03); slab([(-.85,1.35),(.85,1.35),(.6,.62),(0,.42),(-.6,.62)],.04,mat("#c41f18",rough=.5,coat=.3),(0,-.08,0),bevel=.012); torus((0,-.12,-.3),.5,.03,g,(90,0,0)); cyl((0,-.13,.5),.2,.05,g,(90,0,0),bevel=.015); text(t,(0,-.08,-.3),.62,g,depth=.015)
        for d in(-1,1):
            for z in(-1.12,): slab([(0,0),(d*.35,0),(d*.35,.06),(d*.06,.06),(d*.06,.35),(0,.35)],.02,g,(-d*.72,-.07,z),bevel=.004)
    return q.place(loc,rot,s)
def redenvelope():
    redsky(); ground(mat("#ffcdb5",rough=.65),0); env((-1.0,.9,1.95),(-8,-13,-6),1.15,"喜"); env((1.05,.8,1.95),(-8,12,8),1.15,"财"); env((0,-.1,2.05),(-10,0,0),1.38)
    for i in range(26): x=R.uniform(-2.5,2.5); y=R.uniform(-2.2,-.5); coin((x,y,.06+R.uniform(0,.12)),R.uniform(.26,.4),(R.uniform(0,25),R.uniform(-15,15),R.uniform(0,90)))
    for p in((-1.9,-1.0,4.9),(1.9,-1.2,5.2),(-2.1,-1.5,3.2),(2.2,-1.4,2.7),(.3,-1.2,5.9),(-.7,-1.3,4.9),(1.0,-1.5,4.6)): coin(p,.3,(R.uniform(50,110),R.uniform(-40,40),R.uniform(-40,40)))
    confetti(54)
def lantern():
    import kit; sky([(0,"#ffe1c4"),(.5,"#fff0dc"),(1,"#ffc7a0")],"#fff3e4",.85); day(850); view(dof=.45); g=gold()
    kit.lantern((0,.2,3.35),1.45,"#e8281a",.3); kit.lantern((-1.85,1.8,4.9),.7,"#e8281a",.35); kit.lantern((1.9,2.2,5.1),.65,"#ff9320",.4); kit.lantern((-1.95,-.6,1.6),.5,"#ff9320",.4); kit.lantern((2.0,-.8,1.9),.48,"#e8281a",.35); kit.lantern((1.1,5,1.7),.7,"#e8281a",.35); kit.lantern((-1.0,6,6.2),.6,"#ff9320",.4)
    pm=mat("#ff8fa6",sss=.4); br=[]; branch((3.2,.8,6.6),(-1,0,-.15),2.6,.1,mat("#6d4a39"),3,br,.28); branch((-3.2,1.2,.1),(1,0,.35),2.2,.1,mat("#6d4a39"),3,br,.28); R.shuffle(br); [flower((p.x,p.y-.08,p.z),R.uniform(.14,.24),pm,mat("#ffd24a"),5,(R.uniform(60,100),0,0),18,.48,1,.75) for p in br[:60]]; petals(30)
def firecracker():
    redsky(); ground(mat("#ffc9ae",rough=.7),0); r=mat("#e02418",rough=.5,coat=.35); g=gold(); w=mat("#5b3b2b")
    def fc(p,rot,s=1):
        with made() as q: cyl((0,0,0),.19,.95,r,bevel=.03); [cyl((0,0,z),.2,.09,g,bevel=.01) for z in(-.38,.38)]; tube([(0,0,.47),(.04,0,.62),(-.02,0,.75)],.02,w,res=2)
        q.place(p,rot,s)
    for X,top,n,y in((0,5.5,8,.0),(-1.75,5.0,6,1.3),(1.8,5.2,6,1.5)):
        cyl((X,y,top+.35),.55,.5,g,bevel=.05); cyl((X,y,top+.72),.4,.3,r,bevel=.03); tube([(X,y,top+.8),(X,y,7.5)],.04,g,smooth=False); tube([(X,y,top+.3),(X,y,top-n*.52-.2)],.05,mat("#a8231a"),smooth=False)
        for i in range(n):
            for a in(0,72,144,216,288): t=math.radians(a+i*36); fc((X+math.cos(t)*.38,y+math.sin(t)*.38,top-.1-i*.52),(math.sin(t)*38,-math.cos(t)*38*-1,0),.85)
    sp=mat("#ffd23d",emit=5); so=mat("#ff8a2a",emit=4); z=1.05
    for i in range(46): a,b=R.uniform(0,6.28),R.uniform(-1,1.2); d=Vector((math.cos(a)*math.cos(b),math.sin(a)*math.cos(b),math.sin(b))); l=R.uniform(.5,1.25); tube([tuple(Vector((0,0,z))+d*.25),tuple(Vector((0,0,z))+d*l)],[.05,.004],sp if i%2 else so,smooth=False,res=2)
    starsh_=None; ball((0,0,z),.3,mat("#fff3b0",emit=6)); glow((0,-1,z),70,"#ffb03d",.3)
    for i in range(6): a=i*1.05; cloud(math.cos(a)*1.5,.4+math.sin(a)*.9,.25,.6,mat("#fff6ee",rough=1,sss=.5),i)
    confetti(80)
def couplet():
    redsky(); view(pitch=2,cz=2.9); box((0,1.2,3),(9,.3,10),mat("#f3ddc3",rough=.9,vary=.06),bevel=0); wd=mat("#a8432a",rough=.45,vary=.2,vscale=1.5,coat=.2); g=gold()
    box((0,1.0,2.35),(3.2,.2,5.1),mat("#7c2d1d",rough=.5),bevel=.02); [box((d*.79,.88,2.35),(1.5,.12,4.8),wd,bevel=.03) for d in(-1,1)]
    for d in(-1,1):
        for i in range(5):
            for j in range(3): ball((d*(.79)+(j-1)*.45,.8,.75+i*.85),.075,g,seg=16)
        lathe([(.24,0),(.22,.08),(.05,.14)],g,(d*.3,.82,2.6),(90,0,0)); torus((d*.3,.66,2.42),.2,.035,g,(80,0,0))
        q=mat("#e0281c",rough=.75); box((d*2.08,.98,2.65),(.72,.03,4.2),q,bevel=.005); text("\n".join("春回大地" if d>0 else "福满人间"),(d*2.08,.95,2.72),.62,mat("#1c1210",rough=.5),depth=.008)
    box((0,.95,5.35),(3.0,.03,.72),mat("#e0281c",rough=.75),bevel=.005); text("万事如意",(0,.92,5.35),.52,mat("#1c1210",rough=.5),depth=.008)
    for d in(-1,1): 
        q=box((d*.79,.78,3.3),(.78,.02,.78),mat("#e0281c",rough=.75),(0,45,0),bevel=.004); text("福",(d*.79,.75,3.3),.55,g,depth=.01)
    lantern_=__import__("kit").lantern; [lantern_((d*1.85,.0,5.75),.42,"#e8281a",.35) for d in(-1,1)]; box((0,.2,-.1),(5,2,.3),mat("#cdbfae",bump=.2),bevel=.04)
    for d in(-1,1): lathe([(.3,0),(.42,.4),(.36,.5),(.32,.45)],glaze("#3b63b5"),(d*2.0,-.5,.05)); [flower((d*2.0+R.uniform(-.35,.35),-.55+R.uniform(-.2,.2),.75+R.uniform(0,.55)),.2,mat("#ff7f9f",sss=.4),mat("#ffd24a"),5,(R.uniform(30,90),0,R.uniform(-30,30)),18,.48,1,.75) for _ in range(11)]
    petals(18)
def luck():
    redsky(); ground(mat("#ffd2b8",rough=.65),0); r=mat("#e02a1e",rough=.6,coat=.2); g=gold()
    box((0,.8,3.35),(3.15,.09,3.15),r,(0,45,0),bevel=.03); [box((0,.8-.05,3.35),(2.85-.0,.03,2.85),g,(0,45,0),bevel=.005)]; box((0,.73,3.35),(2.75,.03,2.75),r,(0,45,0),bevel=.005)
    for i in range(4): a=math.radians(90*i); flower((math.sin(a)*1.72,.66,3.35+math.cos(a)*1.72),.3,g,mat("#ffdf7a"),8,(90,0,0),12,.3)
    for d in(-1,1):
        with made() as q:
            fuse([ball((0,0,0),(.75,.38,.5)),ball((-.45,0,.05),(.42,.32,.36))],glaze("#ff7a2a",vary=.3,color2="#ffd9a0",vscale=1.2),.04,6); ball((-.55,-.27,.12),.1,glaze("#fff")); ball((-.58,-.34,.12),.06,glaze(EYE)); fm=mat("#ff9a4a",rough=.4,sss=.5,coat=.4)
            for a,l in((35,1.0),(5,1.25),(-25,1.0)): p=petal(l,.32,fm,.2,.45); p.location=(.55,0,.02); p.rotation_euler=rad(90,0,0); p.rotation_mode="QUATERNION"; p.rotation_quaternion=Vector((math.cos(math.radians(a)),0,math.sin(math.radians(a)))).to_track_quat("Y","-Y".replace("-Y","Z"))
            slab([(-.3,0),(.4,0),(.55,.4),(.05,.5)],.04,fm,(0,0,.42),bevel=.01,round_=True); slab([(-.1,0),(.25,0),(.2,-.35),(0,-.3)],.04,fm,(-.05,-.1,-.42),bevel=.01,round_=True)
        q.place((d*1.55,-.6,1.45 if d<0 else 4.9),(0,-18*d if d<0 else 20,0) if d<0 else (0,-20,180),.9)
    for x,y in((-1.9,-1.4),(-1.2,-1.8),(1.6,-1.5),(2.1,-1.0),(.4,-1.9)): coin((x,y,.35),.36,(75,0,R.uniform(-30,30)))
    for x,s in((-.3,.42),(1.0,.36)): fuse([ball((x,-1.3,.25),(s*1.3,s*.8,s*.6)),ball((x-s,-1.3,.5),(s*.5,s*.6,s*.4)),ball((x+s,-1.3,.5),(s*.5,s*.6,s*.4)),ball((x,-1.3,.5),(s*.7,s*.6,s*.55))],gold("#ffcf4a"),.035,6)
    confetti(48)
def happiness():
    redsky(); ground(mat("#ffd6cc",rough=.65),0); g=gold(); [cyl((0,1.4,3.4),2.35-.0*i,.12,mat("#e02a1e",rough=.55,coat=.3),(90,0,0),bevel=.03) for i in(0,)]; torus((0,1.32,3.4),2.2,.045,g,(90,0,0)); [torus((math.sin(i*.5236)*2.2,1.3,3.4+math.cos(i*.5236)*2.2),.17,.03,g,(90,0,0),seg=24) for i in range(12)]
    red=mat("#e02a1e",rough=.5,sss=.2,coat=.2)
    import kit
    def groom(): 
        k=mat("#1c1512",rough=.4); lathe([(.7,0),(.72,.12),(.5,.3),(.45,.5),(.01,.56)],k,(0,.05,3.2)); ball((0,-.55,3.42),(.13,.08,.13),mat("#e23b2a",coat=1)); [slab([(0,-.1),(.75,-.14),(.75,.14),(0,.1)],.03,k,(.65,.15,3.42),bevel=.01),slab([(0,-.1),(-.75,-.14),(-.75,.14),(0,.1)],.03,k,(-.65,.15,3.42),bevel=.01)]; f=ball((0,-.62,1.55),.32,mat("#ff4a3d",rough=.6)); [torus((d*.3,-.6,1.6),.22,.07,mat("#ff4a3d",rough=.6),(90,0,d*20)) for d in(-1,1)]
    person((-1.02,-.2,.0),1.02,"#d92a20","#f0b53a",style="none",arms=((-1.0,1.4),(.75,1.5)),belt="#1c1512",extra=groom)
    def bride():
        for i in range(9): a=math.radians(200+17.5*i+0); ball((math.cos(math.radians(20*i+10))*.72,-.0-.3*math.sin(math.radians(20*i+10)),3.1+.42*math.sin(math.radians(20*i+10))),.13,[g,mat("#ff5a6e",coat=1),mat("#4fc0d8",coat=1)][i%3])
        [tube([(d*.7,-.2,3.15),(d*.76,-.25,2.35)],.025,g) for d in(-1,1)]; [ball((d*.76,-.25,2.3),.07,mat("#ff5a6e",coat=1)) for d in(-1,1)]
    person((1.02,-.2,.0),1.0,"#e0342a","#f6c65a",style="lady",arms=((-.75,1.5),(1.0,1.4)),belt="#f0b53a",female=True,extra=bride); ball((0,-.75,1.6),.34,mat("#ff4a3d",rough=.6)); [torus((d*.42,-.72,1.65),.28,.09,mat("#ff4a3d",rough=.6),(90,0,d*15)) for d in(-1,1)]
    hm=mat("#ff5a5f",coat=.6,rough=.3,sss=.3); 
    for x,y,z,s in((-2.1,-.8,5.4,.3),(2.05,-.9,5.7,.34),(0,.5,5.6,.3),(-2.2,-1.2,3.9,.2),(2.25,-1.2,4.2,.2)): slab([(0,-1),(.95,.05),(.85,.75),(.42,.88),(0,.5),(-.42,.88),(-.85,.75),(-.95,.05)],.5,hm,(x,y,z),(0,R.uniform(-20,20),0),s,.2,True)
    petals(46,"#ff8f9f"); confetti(36)
def firework(x,y,z,s,c,c2,n=30,emit=5,rings=3):
    m=[mat(c,emit=emit),mat(c2,emit=emit)]
    for q in range(rings):
        for i in range(n//(1+(q==2))): a=6.283*i/(n//(1+(q==2)))+q*.1; r=s*(1-.28*q); d=Vector((math.cos(a),0,math.sin(a))); p=Vector((x,y,z)); tube([tuple(p+d*r*.35),tuple(p+d*r*.75+Vector((0,0,-.02*r))),tuple(p+d*r+Vector((0,0,-.1*r)))],[.004,.018*s,.03*s],m[q%2],res=2); ball(tuple(p+d*r+Vector((0,0,-.1*r))),.042*s,m[(q+1)%2],seg=8)
def newyear():
    import kit; sky([(0,"#d5e2f6"),(.5,"#e9effb"),(1,"#a5bdea")],"#f3f6fe",.8); day(950); view(dof=.5,pitch=8,cz=2.8); ground(mat("#f6f9ff",sss=.4),0,.08)
    with made() as g_: hall(3.6,2.2,1.7,mat("#f0d9bd"),mat("#5b7fb8",rough=.4,coat=.3),mat("#3f5f97",rough=.4),mat("#d8382a",rough=.4,coat=.3),door=mat("#a8362a"),base=mat("#c5ccd8"),rh=1.0)
    g_.place((0,2.4,0),scale=1.12); sn=mat("#fff",sss=.4)
    for d in(-1,1): kit.lantern((d*1.25,.75,1.95),.27,"#ef3b22",1.2); kit.lantern((d*2.15,-.4,3.9),.42,"#ef3b22",1.0)
    firework(-1.35,7,6.0,1.55,"#ff5a5a","#ffc23d",emit=1.6); firework(1.6,7,5.75,1.35,"#4f8cff","#ff9ad0",emit=1.6); firework(.1,9,7.2,1.2,"#ffb52e","#ff6a4a",emit=1.6)
    person((-.95,-.9,0),.52,"#e2382c","#fff",style="twin",arms=((-1.0,2.7),(.95,1.2))); person((.85,-1.0,0),.56,"#3f74c9","#fff",style="bun",arms=((-.95,1.2),(1.0,2.7))); env((0,-1.35,.42),(-10,0,0),.27); 
    with made() as s_: ball((0,0,.55),.6,sn); ball((0,0,1.35),.42,sn); [ball((d*.14,-.38,1.42),.045,mat(EYE)) for d in(-1,1)]; lathe([(.06,0),(.005,.35)],mat("#ff8a2a"),(0,-.4,1.33),(95,0,0)); cyl((0,0,1.78),.3,.28,mat("#d8322a")); torus((0,0,1.02),.4,.09,mat("#d8322a"))
    s_.place((2.0,-.9,0),scale=.72); sprinkle(ball((0,0,0),1,sn,seg=8),90,(-3,3),(-3,6),(0,6.6),(.02,.05))
def midautumn():
    import kit,nature; sky([(0,"#cfdcf4"),(.5,"#dfe6f8"),(1,"#7f9ad6")],"#eef2fd",.8); day(900); view(dof=.45,pitch=9,cz=2.8); face_light(); ball((0,14,5.0),3.0,mat("#fff4cf",emit=.95,color2="#f6e2a8",vscale=.5)); ground(mat("#a9bfe0",rough=.7,vary=.1),0,.06); mist(12,1.2,3.5,"#eef2ff",.8)
    [cloud(x,10,z,s,None,i) for i,(x,z,s) in enumerate(((-2.0,3.6,1.3),(2.3,5.3,1.2),(2.0,3.1,1.0)))]
    cyl((0,.2,.85),1.5,.12,mat("#a8593a",coat=.4,rough=.3,vary=.15)); lathe([(.5,0),(.25,.3),(.3,.75)],mat("#8a4529",coat=.3),(0,.2,.05)); 
    for x,y in((-.55,.0),(.5,-.1),(0,.6)): lathe([(.01,0),(.36,0),(.4,.05),(.4,.2),(.36,.25),(.01,.25)],mat("#d98a3d",rough=.35,coat=.35),(x,y,.93),smooth=False,flutes=10,fdepth=.05)
    lathe([(.01,0),(.36,0),(.4,.05),(.4,.2),(.36,.25),(.01,.25)],mat("#e39a4c",rough=.35,coat=.35),(0,.15,1.18),smooth=False,flutes=10,fdepth=.05); 
    person((-1.55,.5,0),.72,"#3f6fc4","#fff",style="bun",arms=((-.9,1.0),(.95,1.6))); person((1.55,.5,0),.7,"#f08fa8","#fff",style="lady",female=True,arms=((-.95,1.6),(.9,1.0))); person((.0,1.7,0),.55,"#f2b13d","#fff",style="twin",arms=((-1.0,2.2),(1.0,2.2)))
    [kit.lantern((x,1.2,z),s,c,.9) for x,z,s,c in((-2.05,4.6,.42,"#ff8a3d"),(2.05,4.4,.42,"#ef3b22"))]
    with made() as q: critter("#fffdf8","#fff","long","#ffb9c4",(.36,.28,.3),"#fff",nose="#ff8c9d",tail=False,eye=.18,n=.3,smooth_=True)
    q.place((-.9,-1.3,0),(0,0,18),.24); q2=clone(q,(1.05,-1.35,0),(0,0,-16),.22)
    br=[]; branch((3.2,.6,6.7),(-1,0,-.25),2.9,.09,mat("#6d4a39"),3,br,.28); R.shuffle(br); [flower((p.x,p.y-.05,p.z),R.uniform(.13,.2),mat("#ffc857",sss=.3),mat("#ff9a1f"),4,(R.uniform(50,90),0,R.uniform(0,90))) for p in br[:60]]; petals(26,"#ffc857")
def dragonboat():
    import kit; sky([(0,"#cfe3f5"),(.5,"#e6f0fa"),(1,"#8fbbe8")],"#f1f7fd",.85); day(1050); view(dof=.45,pitch=15,cz=2.4,height=6.8); kit.water(color="#5b9fd0",waves=.3,scale=1.4); [peak(x,y,h,w,mat(c,rough=1),x+3,1.1,.3,z=-.4) for x,y,h,w,c in((-5,20,6,7,"#a9c4e2"),(5,22,7,8,"#98b7dc"),(0,32,8,12,"#bdd2ea"))]; mist(14,1.5,4,"#eaf2fb",.8,50)
    sk=mat("#2f6fd0",rough=.3,coat=.7,vary=.2,vscale=4); g=gold(); red=glaze("#e0362a")
    with made() as b:
        v=[];f=[]; N=30
        for i in range(N+1):
            t=i/N; x=-3.4+6.8*t; w=.62*math.sin(math.pi*min(.97,max(.03,t)))**.5; z=.35+.75*(2*t-1)**4
            for a in range(9): an=math.pi*a/8; v.append((x,-math.cos(an)*w,z-.55*math.sin(an)))
        for i in range(N):
            for a in range(8): q=i*9+a; f.append((q,q+1,q+10,q+9))
        me=bpy.data.meshes.new("h"); me.from_pydata(v,[],f); me.update(); from kit import _obj; o=_obj(me,sk); m=o.modifiers.new("s","SOLIDIFY"); m.thickness=.09
        for d in(-1,1): tube([(-3.4+6.8*i/16,d*.62*math.sin(math.pi*min(.97,max(.03,i/16)))**.5,.38+.75*(2*i/16-1)**4) for i in range(17)],.06,g); [ball((-2.5+5*i/11,d*.66*math.sin(math.pi*(.13+.74*i/11))**.5,.05+.75*(2*(.13+.74*i/11)-1)**4),(.17,.05,.17),g if i%2 else red) for i in range(12)]
        tube([(-3.2,0,.95),(-3.55,0,1.5),(-3.5,0,2.1)],[.36,.28,.3],sk); dragonhead((-3.75,0,2.25),.62,sk,g,(8,0,-90),"#ff6a3d"); tube([(3.2,0,1.0),(3.7,0,1.7),(3.4,0,2.5),(3.9,0,3.0)],[.3,.2,.12,.02],sk); [tube([(3.4,0,2.5),(3.8+.3*k,0,2.6+.25*k),(4.2+.1*k,0,2.4+.4*k)],[.1,.07,.005],mat("#ff6a3d")) for k in range(3)]
        for i in range(5): 
            x=-1.9+.95*i; person((x,0,.1),.42,["#e8443a","#ffb52e"][i%2],"#fff",style="bun",arms=((-.9,1.3),(1.1,1.6)),rot=(0,0,-62)); tube([(x+.25,-.55,1.35),(x-.15,-1.15,-.25)],.035,mat("#a8693a"),smooth=False); slab([(-.12,-.3),(.12,-.3),(.09,.25),(-.09,.25)],.04,mat("#ffd36a"),(x-.17,-1.17,-.2),(-35,-14,0),bevel=.01)
        cyl((2.75,0,1.15),.34,.45,red,(0,90,0)); [cyl((2.75+d*.23,0,1.15),.33,.02,mat("#fff1d6"),(0,90,0),bevel=0) for d in(-1,1)]; tube([(2.2,0,.6),(2.2,0,3.2)],.03,g,smooth=False); slab([(0,0),(1.2,.15),(1.05,.45),(1.25,.75),(0,.85)],.02,red,(2.2,0,2.3),bevel=.005)
    b.place((.75,.6,.35),(0,0,38),.74); face_light(); f=ball((0,0,0),1,mat("#fff",rough=.4,sss=.3),seg=10); fh=f; [copy(f,(-1.9+R.gauss(0,.8),-1.7+R.gauss(0,.45),R.uniform(0,.25)),None,R.uniform(.04,.13)) for _ in range(90)]; [copy(f,(R.uniform(-2.4,2),R.uniform(-1.4,-.4),R.uniform(.1,.8)),None,R.uniform(.02,.05)) for _ in range(60)]; f.location=(0,-60,-60)
    for k in range(6): p=petal(1.8,.12,mat("#5fae5a",sss=.3),.4,.5); p.location=(2.2+.12*k,-2.0,0); p.rotation_euler=rad(65,0,R.uniform(0,360))
def liondance():
    sky([(0,"#2b0a1c"),(.5,"#5a1230"),(1,"#1a0820")],"#b0606a",.35); night(1000,"#ffe6cc",1200,"#ffae4a"); view(dof=.5); ground(mat("#3a0f22",rough=.35,coat=.3),0)
    r=mat("#e8331f",rough=.6); g=gold(); w="#fff3df"
    h=fuse([ball((0,.2,3.3),(1.5,1.25,1.25)),ball((0,-.55,2.95),(1.15,.7,.6))],None); fur(h,"#e8331f",.09,5000,11); ball((0,-.95,2.45),(1.0,.45,.5),mat("#5a0c10",rough=.4)); 
    j=ball((0,-.75,1.95),(1.02,.75,.28)); fur(j,"#e8331f",.08,1800,10); [box((x,-1.32,2.42+.0),(.22,.12,.24),mat("#fffdf2",coat=1),bevel=.04) for x in(-.55,-.3,-.05,.2,.45)]; ball((0,-1.15,2.08),(.5,.35,.12),mat("#ff7a7a",rough=.3,coat=.6))
    for e,c,y in((w,.2,2.68),): t=torus((0,-.55,2.66),1.12,.16,None,(74,0,0),arc=360); t.scale=(1,.62,1); fur(t,w,.17,3500,12)
    for d in(-1,1):
        ball((d*.6,-.92,3.5),(.42,.25,.42),glaze("#fffdf5")); ball((d*.58,-1.14,3.5),(.22,.08,.24),glaze(EYE)); ball((d*.52,-1.21,3.6),.06,mat("#fff",emit=3)); t=torus((d*.6,-.85,3.52),.45,.08,None,(84,0,d*8)); fur(t,"#ffc63d",.13,1300,11); t=tube([(d*.2,-1.0,4.05),(d*.65,-1.0,4.25),(d*1.1,-.7,4.05)],[.1,.15,.06],None); fur(t,w,.13,1200,11)
        t=ball((d*1.55,.1,3.9),(.42,.15,.36),rot=(0,-d*30,0)); fur(t,"#ffc63d",.12,1200,11); ball((d*1.35,-.65,2.75),.22,mat("#ffd23d",rough=.6)); 
        t=fuse([tube([(d*.6,.3,1.9),(d*.75,-.3,1.1),(d*.75,-.5,.45)],[.42,.36])],None); fur(t,"#ffc63d",.13,2200,12); ball((d*.75,-.75,.2),(.32,.45,.2),mat("#e8331f",coat=.4,rough=.4)); torus((d*.75,-.45,.55),.38,.08,mat(w,rough=.7),seg=24)
    ball((0,-1.22,3.12),(.32,.24,.24),mat("#ff7ab0",rough=.3,coat=.7)); lathe([(.24,0),(.2,.4),(.05,.75)],g,(0,-.1,4.35)); ball((0,-.1,5.15),.2,mat("#ff5a4a",emit=.6)); torus((0,-.75,4.25),.22,.05,g,(65,0,0)); ball((0,-.83,4.28),.17,mat("#bfeaff",metal=1,rough=.05))
    t=fuse([ball((0,1.7,1.9),(1.4,1.3,1.3)),ball((0,3.0,1.8),(1.3,1.2,1.2))],None); fur(t,"#ffc63d",.16,3500,12)
    ball((1.75,-1.6,.55),.5,mat("#ff9a2e",emit=.35)); [torus((1.75,-1.6,.55),.5,.03,g,(a,b,0)) for a,b in((0,0),(90,0),(90,60),(90,120))]
    lt=__import__("kit").lantern; [lt((d*2.05,1.5,5.3),.48,"#ff4a26",3) for d in(-1,1)]; confetti(110); motes(30,"#ffc86a",10)
def qixi():
    import kit,nature; sky([(0,"#2a1a5e"),(.5,"#3a2a86"),(1,"#0c1038")],"#8a80e0",.4); night(700,"#cdd0ff",900,"#ff9ad0"); view(dof=.5,pitch=5,cz=2.8); face_light(420); stars(130); m=ball((0,16,4.7),2.35,mat("#ffeec4",emit=1.6,color2="#f3cf8f",vscale=.5))
    bk=mat("#141230",rough=.35,coat=.5); wh=mat("#eef0ff",rough=.5,emit=.15)
    def mag(p,rot,s):
        with made() as q: fuse([ball((0,0,0),(.42,.2,.2)),ball((-.38,0,.13),(.17,.15,.16)),tube([(.3,0,.02),(.75,0,-.02),(1.05,0,-.05)],[.12,.05,.03])],bk,.03,4); ball((0,-.05,-.07),(.3,.18,.14),wh); lathe([(.05,0),(.005,.18)],mat("#f2b13d"),(-.52,0,.13),(0,-90,0)); [petal(.75,.24,bk,.3,.45).__setattr__("rotation_euler",(math.radians(30),0,0 if d>0 else math.pi)) for d in(-1,1)]
        q.place(p,rot,s)
    for i in range(34): t=i/33; x=-2.9+5.8*t; mag((x,R.uniform(-.5,.7),1.55+1.0*math.sin(math.pi*t)+R.uniform(-.14,.1)),(R.uniform(-10,10),-22+44*t,R.uniform(-20,20)+(180 if i%2 else 0)),R.uniform(.62,.85))
    for x,y,z,s in((-1.9,-1,5.2,.55),(1.8,-1,5.6,.5),(2.1,-1,3.9,.45),(-2.2,-.8,3.6,.42)): mag((x,y,z),(0,R.uniform(-20,20),R.uniform(-30,30)),s)
    person((-.62,0,2.62),.6,"#4f8fe0","#fff",style="bun",arms=((-.7,1.1),(1.15,1.75)),rot=(0,0,16),emit=.08); person((.62,0,2.62),.58,"#ff8fc0","#fff",style="lady",female=True,arms=((-1.15,1.75),(.7,1.1)),rot=(0,0,-16),emit=.08); rb=mat("#ffd0ea",emit=.5,rough=.4,alpha=.85); tube([(1.0,.3,3.6),(1.9,.2,4.3),(2.0,.1,3.3),(2.7,0,3.0)],[.03,.12,.12,.01],rb); tube([(.3,.5,4.6),(1.0,.5,5.2),(1.7,.4,4.6),(2.3,.4,5.0)],[.03,.12,.1,.01],rb)
    cm=mat("#a89af0",rough=1,sss=.5); [cloud(x,y,z,s,cm,i) for i,(x,y,z,s) in enumerate(((-1.9,-1.4,.0,1.2),(1.8,-1.5,-.1,1.3),(0,-1.2,.2,1.1),(-2.6,1,1.0,1.0),(2.6,1,1.1,1.0)))]; hm=mat("#ff6fa5",emit=1.2); [slab([(0,-1),(.95,.05),(.85,.75),(.42,.88),(0,.5),(-.42,.88),(-.85,.75),(-.95,.05)],.5,hm,(x,-.3,z),(0,R.uniform(-15,15),0),s,.2,True) for x,z,s in((0,5.25,.24),(-.45,5.7,.13),(.42,5.85,.11))]; motes(40,"#ffd9f0",10)
def nian():
    sky([(0,"#ffe3a8"),(.5,"#ffd280"),(1,"#f0a13c")],"#ffe3b5",.85); lamp((-6,-8,10),1200,"#fff0d6",3); lamp((6,8,8),1300,"#ffcb80",4); view(dof=.5); ground(mat("#fff3d6",sss=.3),0,.1); g=gold(); R.seed(3)
    b=fuse([ball((0,1.0,1.5),(1.45,1.35,1.35)),ball((0,.3,2.1),(1.25,1.0,1.1))]+[tube([(d*.95,.0,1.6),(d*1.2,-.5,.9),(d*1.15,-.75,.35)],[.5,.42]) for d in(-1,1)],None); fur(b,"#b3261c",.13,7000,13); t=ball((0,-.35,1.6),(.7,.6,.85)); fur(t,"#ffd98a",.12,2200,12)
    h=fuse([ball((0,-.1,3.35),(1.4,1.1,1.1)),ball((0,-.75,2.95),(1.0,.6,.55)),ball((-.7,-.6,3.75),(.5,.4,.25)),ball((.7,-.6,3.75),(.5,.4,.25))],None); fur(h,"#c92e20",.09,7000,12)
    mn=mat("#ff9a1f",rough=.5,sss=.2,vary=.3); m2=mat("#ffc83d",rough=.4)
    for L,(n,r0,r1,y) in enumerate(((26,1.2,2.45,.55),(22,1.05,2.0,.25),(18,.9,1.6,.0))):
        for i in range(n): a=6.283*(i+.5*L)/n; x,z=math.cos(a),math.sin(a); tube([(x*r0,y,3.3+z*r0),(x*(r0+r1)/2-z*.12,y-.12,3.3+z*(r0+r1)/2+x*.12),(x*r1+z*.1,y-.1,3.3+z*r1-x*.1)],[.24,.19,.01],[mn,m2][(i+L)%2],res=4)
    for d in(-1,1):
        ball((d*.55,-1.0,3.55),(.32,.2,.34),glaze("#fff6c8",emit=.5)); ball((d*.52,-1.17,3.55),(.12,.08,.22),glaze(EYE)); ball((d*.47,-1.24,3.66),.05,mat("#fff",emit=3)); tube([(d*1.0,-.75,4.05),(d*.6,-1.08,4.0),(d*.2,-1.05,3.8)],[.05,.17,.06],m2); lathe([(.1,0),(.07,.25),(.005,.45)],mat("#fffdf0",coat=1),(d*.62,-1.25,2.62),(180 if False else 8,0,0)); lathe([(.3,0),(.24,.45),(.1,.95),(.01,1.3)],g,(d*.62,-.1,4.2),(0,d*24,0)); ball((d*.16,-1.38,3.18),(.08,.05,.07),mat("#3a0a08")); [lathe([(.1,0),(.06,.15),(.005,.3)],mat("#fff6df",coat=1),(d*1.15+(q-1)*.2,-1.12,.16),(95,0,0)) for q in range(3)]
    ball((0,-1.28,3.2),(.34,.2,.22),mat("#8a1510",coat=.6,rough=.3)); slab([(-.72,.1),(-.3,-.05),(.3,-.05),(.72,.1),(.5,-.38),(0,-.52),(-.5,-.38)],.3,mat("#5a0c10",rough=.4),(0,-1.12,2.72),bevel=.05,round_=True); [lathe([(.07,0),(.04,-.14),(.004,-.26)],mat("#fffdf0",coat=1),(x,-1.3,2.74)) for x in(-.45,-.2,.05,.28,.5)]
    lathe([(.2,0),(.14,.4),(.01,.85)],g,(0,-.5,4.4),(-14,0,0)); [ball((R.uniform(-.9,.9),R.uniform(1.0,1.9),2.2+R.uniform(0,.5)),.1,m2) for _ in range(6)]
    for x,y,z,s in((-1.9,4,5.7,1.0),(2.0,4,5.3,.9)): firework(x,y+4,z,s*1.5,"#fff3b0","#ff6a2a",26,2.2)
    r=mat("#e02418",rough=.5,coat=.35); [ (cyl((x,y,.18),.15,.7,r,(80,0,a),bevel=.02),cyl((x+.34*math.sin(math.radians(a)),y-.34*math.cos(math.radians(a)),.2),.155,.07,g,(80,0,a),bevel=.01)) for x,y,a in((-2.0,-1.7,40),(-1.4,-2.0,-20),(1.9,-1.8,-50),(1.4,-2.1,15),(0,-2.2,80))]; sprinkle(ball((0,0,0),1,mat("#fffdf0",emit=.6),seg=8),80,(-3,3),(-3,5),(0,6.6),(.02,.05)); confetti(40)
