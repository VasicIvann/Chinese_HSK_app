from kit import *
from kit import _obj
import kit
from places import willow,tree
from food import steam
FAM="idioms"; ORDER="mamahuhu sixinyiyi renshan jiayou snakefeet rabbitstump wellfrog cow sheep fishwater tigerfox dragoneyes".split()
def field(c="#b4d877",s=((0,"#fdf0d2"),(.5,"#fff5e2"),(1,"#a5d6ee")),n=200,h=8): sky(list(s),"#fff6e6",.86); day(1050); view(dof=.45,pitch=h,cz=2.7); ground(mat(c,vary=.25,vscale=1.2),0,.1); grass(n,(-3,3),(-1.5,6),0,(.18,.45)); mist(12,1.1,3,s[1][1],.85,40)
def horse(loc,s,rot,c="#c07a3c",d="#4a2a1c",W=False):
    c=clay(c,vary=.1); d=mat(d,rough=.7)
    with made() as g:
        fuse([ball((0,.75,1.3),(.95,1.05,1.0)),ball((0,.1,1.9),(.8,.75,.85)),tube([(0,.05,2.2),(0,-.15,3.0),(0,-.35,3.6)],[.62,.48]),ball((0,-.55,3.75),(.6,.62,.6)),tube([(0,-.8,3.65),(0,-1.25,3.3),(0,-1.45,3.1)],[.46,.42])]+[ball((k*.75,.1,.5),(.42,.68,.48)) for k in(-1,1)]+[tube([(k*.42,-.2,1.9),(k*.45,-.55,1.0),(k*.42,-.6,.3)],[.27,.2]) for k in(-1,1)]+[lathe([(.18,0),(.12,.3),(.01,.55)],None,(k*.33,-.4,4.2),(0,k*10,0)) for k in(-1,1)],c,.045,8)
        [ball((k*.42,-.68,.14),(.24,.27,.17),d) for k in(-1,1)]; [ball((k*.5,-.95,3.8),(.12,.12,.16),glaze(EYE)) for k in(-1,1)]; [ball((k*.5+.0,-1.06,3.87),.035,mat("#fff",emit=3)) for k in(-1,1)]; [ball((k*.17,-1.82,3.12),(.06,.04,.07),mat("#6b3a24")) for k in(-1,1)]; [ball((k*.42,-1.35,3.3),(.12,.08,.08),mat("#ff9d92")) for k in(-1,1)]; slab([(-.1,0),(.1,0),(.07,.7),(-.07,.7)],.06,mat("#fff"),(0,-1.17,3.55),(-28,0,0),bevel=.02)
        for i in range(46): t=R.random(); p=Vector((R.uniform(-.12,.12),.05-.45*t+.25,2.6+1.75*t)); k=R.choice([-1,1]); tube([tuple(p),(p.x+k*.42,p.y+.05,p.z+.05),(p.x+k*(.62+R.uniform(0,.2)),p.y-.05,p.z-.55)],[.12,.1,.005],d,res=3)
        [tube([(0,-.45,4.3),(k*.12,-.95,4.25),(k*.16,-1.1,3.95)],[.1,.08,.005],d,res=3) for k in(-1,0,1)]
        [tube([(0,1.6,1.3),(.9,1.6,1.5),(1.3+.1*q,1.5,.6-.1*q)],[.12,.14,.01],d,res=3) for q in range(4)]
    return g.place(loc,rot,s)
def cub(loc,s,rot,c="#f0932b",st="#2a1712",kind="tiger",smooth_=True,n=.3):
    with made() as g:
        if kind=="tiger":
            critter(c,"#fff6e8","round","#fbd7c0",n=n,smooth_=smooth_); k=clay(st)
            for d in(-1,1):
                for z,l in((3.6,.5),(3.2,.55),(2.85,.42)): tube([(d*1.38,-.25,z),(d*(1.36-l*.4),-.72,z-.03),(d*(1.25-l*.9),-.98,z)],[.02,.09,.02],k)
                for z in(2.1,1.6): tube([(d*1.12,.3,z),(d*.98,-.35,z-.05),(d*.75,-.55,z)],[.02,.09,.02],k)
            for z,l in((4.42,.34),(4.17,.28),(3.95,.2)): tube([(-l,-.75-(4.42-z)*.6,z+.02),(0,-.85-(4.42-z)*.65,z-.02),(l,-.75-(4.42-z)*.6,z+.02)],[.03,.08,.03],k)
    return g.place(loc,rot,s)
def mamahuhu():
    field(); horse((-.98,.1,0),1.02,(0,0,14)); 
    with made() as g: critter("#f0932b","#fff6e8","round","#fbd7c0",n=.8); k="#2a1712"; [ (lambda t:fur(t,k,.05,500,10))(tube([(d*1.42,-.2,z),(d*(1.36-l*.4),-.7,z-.03),(d*(1.25-l*.9),-.97,z)],[.02,.09,.02],None,res=3)) for d in(-1,1) for z,l in((3.6,.5),(3.2,.55),(2.85,.42))]; [ (lambda t:fur(t,k,.05,500,10))(tube([(-l,-.75-(4.42-z)*.6,z+.02),(0,-.83-(4.42-z)*.65,z-.02),(l,-.75-(4.42-z)*.6,z+.02)],[.03,.08,.03],None,res=3)) for z,l in((4.42,.34),(4.17,.28),(3.95,.2))]
    g.place((1.05,-.1,0),(0,0,-10),.92); [cloud(x,8,z,s,None,i) for i,(x,z,s) in enumerate(((-1.8,5.7,1.1),(1.9,6.1,1.0)))]
    for i in range(36): x,y=R.uniform(-2.6,2.6),R.uniform(-1.8,-1.0); flower((x,y,R.uniform(.15,.35)),R.uniform(.14,.2),mat(R.choice(["#fff","#ffd0dc","#ffe28a"]),sss=.4),mat("#f7b52b"),6,(45,0,0),20,.32)
def heart(p,s,m,r=0,d=.55): return slab([(0,-1),(.95,.05),(.85,.75),(.42,.88),(0,.5),(-.42,.88),(-.85,.75),(-.95,.05)],d,m,p,(0,r,0),s,.22,True)
def sixinyiyi():
    sky([(0,"#ffe0d8"),(.5,"#fff0ea"),(1,"#ffc4c6")],"#fff4f1",.9); day(1050); view(dof=.45); ground(mat("#ffd2cc",rough=.7),-.55); m=mat("#dc1626",rough=.2,coat=1,sss=.08)
    o=heart((0,.4,3.25),2.0,m,0,.62); a=o.modifiers.new("r","REMESH"); a.mode="VOXEL"; a.voxel_size=.03; a=o.modifiers.new("s","SMOOTH"); a.factor=.6; a.iterations=26; o.data.shade_smooth()
    g=gold(); torus((0,.4,3.1),2.5,.035,g,(74,18,0),seg=90); [ball((2.5*math.cos(a),.4+2.5*math.sin(a)*math.cos(math.radians(74)),3.1+2.5*math.sin(a)*math.sin(math.radians(74))*.95),.09,g) for a in()]
    tube([(-2.6,-.9,1.4),(-1.6,-1.2,2.0),(-.6,-1.25,1.6),(.2,-1.2,2.1),(1.2,-1.2,1.7),(2.7,-.9,2.4)],.045,mat("#c9202a",rough=.6)); pm=mat("#fff1ec",sss=.4)
    for i in range(13): a=i*.483*1.0; flower((math.cos(a)*2.05*(1 if i%2 else .92),-.35+R.uniform(-.2,.2),.35+.35*abs(math.sin(a))),R.uniform(.3,.42),[pm,mat("#ff9dab",sss=.4)][i%2],mat("#ffd24a"),5,(60,0,R.uniform(-30,30)),18,.48,1,.75)
    s_=mat("#ff8f95",coat=.6,sss=.4,rough=.3); [heart((x,y,z),s,s_,r,.6) for x,y,z,s,r in((-1.95,1,5.7,.3,-15),(1.95,1,5.8,.34,14),(-2.2,.5,3.9,.2,10),(2.25,.6,3.7,.22,-14),(.1,1,6.2,.2,0),(-1.2,1.2,6.2,.15,20),(1.1,1.2,6.35,.14,-10))]; petals(44,"#ff9dab")
def renshan():
    sky([(0,"#f3dfc6"),(.5,"#fdf1de"),(1,"#9fd0ee")],"#fff5e6",.88); day(1050); view(dof=.25,pitch=15,cz=2.7,height=7.0); H=lambda x,y: .0 if y<1.2 else (y-1.2)*.62*math.exp(-((x)/(2.7+.0*y))**2)+.0; 
    cs=["#e8564a","#4f8fd0","#f2b13d","#6fb35c","#f08fb0","#8a6fc8","#3fb0a8","#f58a3d","#f7f1e4"]; hs=["#1c1512","#2b1c14","#3a2417"]; sk=["#ffd9bd","#f7c9a4","#eab68c"]
    ground(mat("#d9c7a8"),-.05,0,fn=lambda x,y:H(x,y)); protos=[]
    for i in range(18):
        with made() as g:
            lathe([(.01,0),(.42,0),(.4,.5),(.3,.85),(.12,1.0)],mat(cs[i%9],rough=.7,sss=.2),seg=16); ball((0,0,1.25),(.32,.3,.32),mat(sk[i%3],sss=.4,emit=.12),seg=16); 
            if i%3==0: ball((0,.06,1.33),(.35,.33,.29),mat(hs[i%3]),seg=16)
            elif i%3==1: ball((0,.06,1.33),(.35,.33,.29),mat(hs[1]),seg=16); [ball((d*.27,.05,1.6),.12,mat(hs[1]),seg=10) for d in(-1,1)]
            else: lathe([(.52,0),(.28,.14),(.01,.32)],mat("#dcb568"),(0,0,1.45),smooth=False,seg=20)
            [ball((d*.12,-.28,1.27),.035,mat(EYE),seg=8) for d in(-1,1)]; 
            if i%4==0: [tube([(d*.3,0,.8),(d*.5,-.1,1.2),(d*.42,-.1,1.6)],.08,mat(cs[i%9]),res=2) for d in(-1,1)]
        e=g.place((0,-90,0)); protos.append((g,e))
    n=0
    for j in range(17):
        y=-2.2+j*.62
        for i in range(-6,7):
            x=i*.62+(j%2)*.31+R.uniform(-.1,.1); 
            if abs(x)>3.5: continue
            g,e=R.choice(protos); clone(g,(x,y+R.uniform(-.12,.12),H(x,y)+R.uniform(-.03,.05)),(0,0,R.uniform(-28,28)),R.uniform(.62,.78)); n+=1
    r=mat("#d8322a",rough=.5); 
    for x,y,c in((-1.6,1.6,"#d8322a"),(1.5,3.0,"#f2a53a"),(.2,5.2,"#4f8fd0")): z=H(x,y); tube([(x,y,z),(x,y,z+2.5)],.03,gold(),smooth=False); slab([(0,0),(1.0,.12),(.85,.35),(1.0,.62),(0,.7)],.02,mat(c),(x,y,z+1.75),bevel=.005)
    [kit.lantern((x,2,z),s,"#e8281a",.4) for x,z,s in((-2.1,6.0,.42),(2.1,6.2,.4),(0,6.9,.45))]; [cloud(x,14,z,s,None,i) for i,(x,z,s) in enumerate(((-2.6,9.0,1.4),(2.8,8.4,1.3)))]
def jiayou():
    sky([(0,"#ffe0b4"),(.5,"#fff1d9"),(1,"#ffbf86")],"#fff5e6",.9); day(1050); view(dof=.45,pitch=7,cz=2.75); t=mat("#e8754f",rough=.8,vary=.08); ground(t,0); 
    for i in range(-3,4): o=box((i*1.15,10,.006),(.06,40,.01),mat("#fffaf0"),bevel=0)
    for i in range(8): box((-2.0+.57*i,-1.75,.01),(.285,.28,.012),mat("#fffaf0"),bevel=0); box((-1.715+.57*i,-2.03,.01),(.285,.28,.012),mat("#fffaf0"),bevel=0)
    def runner(x,y,s,c,hair,st):
        def ban(): torus((0,.02,2.98),.66,.07,mat("#ffd23d",rough=.6),(6,0,0))
        person((x,y,0),s,c,"#fff",hair=hair,style=st,arms=((-.95,3.0,-.3),(1.0,3.05,-.3)),extra=ban)
    runner(0,-.4,1.15,"#e23b2e","#1c1512","bun"); w=mat("#ffd23d",rough=.4,coat=.5)
    [cyl((d*2.05,3.2,2.2),.12,4.6,mat("#fff7ea",rough=.5)) for d in(-1,1)]; box((0,3.2,4.6),(4.6,.16,.95),mat("#e23b2e",rough=.6),bevel=.03); text("加油",(0,3.08,4.6),.55,mat("#fff6d8"),depth=.02)
    for d in(-1,1):
        for r_ in range(3):
            for i in range(4): person((d*(2.0+.55*i),5.2+1.1*r_,.45+.6*r_),.32,["#4f8fd0","#f2b13d","#6fb35c","#f08fb0"][(i+r_)%4],"#fff",style=["bun","twin","lady"][(i+r_)%3],arms=((-1.0,3.0),(1.0,3.0)))
        for i in range(2): fuse([ball((d*(1.65+.0*i),-1.0+.0*i,1.2),(.0001,)*3)],w) if False else 0
    fm=mat("#ff8a2a",emit=.5,rough=.4); fy=mat("#ffd23d",emit=.7,rough=.4)
    lathe([(.09,-1.0),(.2,-.1),(.26,0),(.0,.02)],gold(),(1.18,-.75,4.15)); [tube([(1.18+math.cos(a)*.12,-.75+math.sin(a)*.12,4.15),(1.18+math.cos(a)*.26,-.75+math.sin(a)*.2,4.5),(1.18+math.cos(a)*.1,-.75,4.85+.14*(i%3))],[.12,.11,.005],[fm,fy][i%2]) for i,a in enumerate([k*.9 for k in range(7)])]
    for c in("#ffc83d","#e2301c","#4fb0e0","#6fc05c"): sprinkle(slab([(-.1,-.05),(.1,-.05),(.1,.05),(-.1,.05)],.008,mat(c,rough=.35),bevel=.001),28,(-2.8,2.8),(-3,4),(.3,6.6),(.7,1.4))
    [tube([(0+math.cos(a)*1.6,9,3.2+math.sin(a)*1.6),(math.cos(a)*6,9,3.2+math.sin(a)*6)],[.05,.4],mat("#ffd9a0",emit=.5,rough=1)) for a in [i*.3927 for i in range(16)]]
def snakefeet():
    sky([(0,"#d5e4f2"),(.5,"#eef5fb"),(1,"#bcd2ec")],"#f7fbff",.9); day(1050); view(dof=.45,pitch=24,cz=1.45,height=6.0); ground(mat("#c99a68",rough=.55,vary=.15,vscale=.7),0); box((0,.9,.03),(4.6,5.2,.05),mat("#fffdf6",rough=.85),(0,0,-3),bevel=.01); [cyl((0,.9+d*2.62,.12),.14,5.0,mat("#8a4a2c",coat=.3),(0,90,-3)) for d in(-1,1)]
    s=mat("#3f9a6a",rough=.3,coat=.7,vary=.3,vscale=4); b=mat("#fff0a8",rough=.4); pts=[(-1.9,-.6,.25),(-1.3,.2,.27),(-.5,.0,.3),(.2,.7,.32),(-.3,1.6,.33),(.5,2.3,.36),(1.3,1.7,.4),(1.35,.9,.7),(1.0,.35,1.35),(.75,.0,2.0)]; sp=spline(pts,10); tube(sp,[.05,.2,.28,.3,.32,.32,.31,.29,.27],s,res=8); [ball((sp[i][0],sp[i][1],sp[i][2]+.27),(.12,.12,.07),b,seg=14) for i in range(14,72,6)]
    fuse([ball((.72,-.1,2.15),(.45,.5,.36)),ball((.72,-.45,2.05),(.32,.3,.24))],s,.035,5); [ball((.72+d*.3,-.42,2.36),(.12,.1,.13),glaze(EYE)) for d in(-1,1)]; [ball((.72+d*.3-.04,-.51,2.42),.035,mat("#fff",emit=3)) for d in(-1,1)]; [ball((.72+d*.38,-.5,2.05),(.1,.05,.07),mat("#ff9d92")) for d in(-1,1)]; tube([(.72,-.72,2.0),(.72,-1.0,1.95),(.6,-1.18,2.02)],[.028,.024,.006],mat("#e5383b")); tube([(.72,-.98,1.95),(.84,-1.18,2.0)],[.024,.006],mat("#e5383b"),smooth=False)
    k=mat("#e2543a",rough=.5,coat=.4); w=mat("#fff"); 
    for x,y,z,a in((-.95,-.05,.2,200),(-.75,.45,.2,20),(-.35,1.35,.25,175),(.35,1.1,.25,-10),(.9,2.55,.25,60),(1.75,1.75,.25,0)): d=Vector((math.cos(math.radians(a)),math.sin(math.radians(a)),0)); tube([(x,y,z+.1),(x+d.x*.25,y+d.y*.25,z+.05),(x+d.x*.38,y+d.y*.38,.12)],[.09,.075],s); ball((x+d.x*.48,y+d.y*.48,.17),(.22,.17,.13),k,(0,0,a)); ball((x+d.x*.48,y+d.y*.48,.09),(.24,.19,.05),w,(0,0,a))
    from arts import onebrush; onebrush((1.65,.35,.35),(-18,24,0),.95,"#c9a35c"); lathe([(.01,0),(.55,.02),(.7,.2),(.66,.36),(.58,.34),(.01,.2)],glaze("#f4fbff"),(-1.75,-1.75,0)); cyl((-1.75,-1.75,.27),.55,.03,mat("#14110f",rough=.05),bevel=0); torus((-1.75,-1.75,.34),.63,.03,glaze("#2f63bd"))
    lathe([(.3,0),(.42,.3),(.36,.75),(.2,.95),(.26,1.15),(.2,1.15)],glaze("#7fa9d8"),(2.0,-1.7,0)); [ball((R.uniform(-1.9,1.8),R.uniform(-1.4,3),.065),(R.uniform(.03,.08),)*2+(.01,),mat("#14110f"),seg=12) for _ in range(12)]
def rabbitstump():
    field("#b9d77c",((0,"#e0ecf6"),(.5,"#f1f7fb"),(1,"#9cc8ec"))); wd=mat("#a8764a",vary=.25,bump=.4,bscale=7); 
    o=lathe([(1.35,0),(1.0,.25),(.88,.8),(.9,1.55),(.86,1.6)],wd,(.55,.7,0),flutes=9,fdepth=.06); cyl((.55,.7,1.6),.86,.04,mat("#e8c48f"),bevel=.01); [torus((.55,.7,1.63),r,.018,mat("#b98a55")) for r in(.2,.4,.6,.78)]; [tube([(.55+math.cos(a)*.9,.7+math.sin(a)*.9,.3),(.55+math.cos(a)*1.4,.7+math.sin(a)*1.4,.12),(.55+math.cos(a)*1.9,.7+math.sin(a)*1.8,-.05)],[.3,.18,.05],wd) for a in(.3,1.6,2.9,4.0,4.9,5.7)]
    def hat(): lathe([(1.05,0),(.55,.3),(.02,.7)],mat("#e0b964",vary=.2,vscale=9),(0,.02,3.02),smooth=False)
    person((.55,.75,1.45),.92,"#5f8fc0","#f7f1e2",style="none",arms=((-.72,2.3,-.62),(.9,.5)),extra=hat,belt="#8a5a34")
    with made() as g: critter("#fffaf4","#fff","long","#ffb9c4",(.36,.28,.3),"#fff",nose="#ff8c9d",tail=False,eye=.18,n=.6)
    g.place((-1.55,-.95,0),(0,0,22),.43); [flower((x,y,h),.18,mat(R.choice(["#fff","#ffd0dc","#ffe28a"]),sss=.4),mat("#f7b52b"),6,(45,0,0),20,.32) for x,y,h in [(R.uniform(-2.6,2.6),R.uniform(-1.9,2.5),R.uniform(.15,.35)) for _ in range(34)] if abs(x-.5)>1.2 or y<-1.2]
    tree(-2.3,4,0,1.7); tree(2.5,5,0,1.9,"#9ccc62"); w=mat("#fff",emit=.6,alpha=.85); [text("z",(1.75+.35*i,-.2,4.6+.5*i),.28+.09*i,mat("#4f7fb8"),depth=.03) for i in range(3)]; [cloud(x,9,z,s,None,i) for i,(x,z,s) in enumerate(((-1.7,6.3,1.1),(2.2,6.7,1.0)))]
def frog(loc,s,rot=(0,0,0)):
    m=mat("#6cc04a",rough=.25,coat=.7,sss=.3,vary=.2,vscale=2); b=mat("#fff6c9",rough=.35,coat=.5,sss=.3)
    with made() as g:
        fuse([ball((0,.3,.95),(1.15,1.05,.9)),ball((0,-.25,1.55),(1.05,.85,.7))]+[ball((d*.6,-.2,2.15),(.4,.38,.4)) for d in(-1,1)]+[ball((d*1.1,.25,.5),(.5,.8,.48)) for d in(-1,1)]+[tube([(d*.65,-.5,.9),(d*.75,-.9,.45),(d*.7,-1.05,.12)],[.24,.18]) for d in(-1,1)],m,.045,8); ball((0,-.62,.85),(.72,.5,.62),b); ball((0,-.8,1.38),(.85,.42,.3),b)
        for d in(-1,1): ball((d*.6,-.45,2.22),(.29,.18,.3),glaze("#fffdf0")); ball((d*.57,-.6,2.3),(.15,.07,.17),glaze(EYE)); ball((d*.53,-.66,2.38),.05,mat("#fff",emit=3)); ball((d*.8,-.82,1.55),(.14,.07,.09),mat("#ff9d92")); [ball((d*(.7+.17*(q-1)),-1.25,.1),(.09,.16,.07),m) for q in range(3)]; [ball((d*(1.25+.18*(q-1)),-.55,.08),(.1,.22,.07),m) for q in range(3)]
        tube([(-.62,-1.0,1.55),(0,-1.24,1.42),(.62,-1.0,1.55)],.03,mat("#3a6a28"))
    return g.place(loc,rot,s)
def wellfrog():
    sky([(0,"#d7e6ea"),(.5,"#e8f2f4"),(1,"#7fbce8")],"#f3fafb",.9); lamp((-2,-6,12),1500,"#fffaf0",4,(0,0,1)); lamp((5,-8,4),350,"#dff0ff",4); view(pitch=20,cz=2.7,height=7.2)
    st=[mat(c,rough=.85,bump=.3,bscale=6,vary=.12) for c in("#a9b4b0","#97a5a2","#b9c2bc","#8b9a98")]
    for r in range(14):
        for i in range(18):
            a=6.283*(i+.5*(r%2))/18
            if math.sin(a)<-.35 and r>1: continue
            box((math.cos(a)*2.65,1.2+math.sin(a)*2.4,-.35+r*.52),(.92,.55,.48),R.choice(st),(R.uniform(-2,2),R.uniform(-2,2),math.degrees(a)+90),bevel=.08)
    kit.water(color="#5fa6a8",waves=.12,z=.0); mm=mat("#7fb04f",rough=1,sss=.2); 
    for _ in range(60): a=R.uniform(-.3,3.45); z=R.uniform(.1,6.8); ball((math.cos(a)*2.33,1.2+math.sin(a)*2.1,z),(R.uniform(.12,.32),.12,R.uniform(.08,.2)),mm,(0,0,math.degrees(a)+90),seg=12)
    [tube([(math.cos(a)*2.25,1.2+math.sin(a)*2.0,7),(math.cos(a)*2.15,1.2+math.sin(a)*1.95,6-l*.5),(math.cos(a)*2.2,1.2+math.sin(a)*1.95,6-l)],[.05,.02],mat("#5d9a45"),res=2) for a,l in((.9,2.2),(1.3,1.2),(2.0,2.8),(2.5,1.6))]
    P=petal(1,.36,mat("#5fae45",sss=.3),.2,.6); [copy(P,(math.cos(a)*2.1,1.1+math.sin(a)*1.9,6.4-R.uniform(0,l)),(R.uniform(100,150),0,R.uniform(0,360)),R.uniform(.25,.4)) for a,l in((.9,2.2),(1.3,1.2),(2.0,2.8),(2.5,1.6)) for _ in range(9)]; P.hide_render=True
    cyl((0,-.3,.12),1.5,.2,mat("#5da66a",rough=.4,vary=.2),bevel=.05); frog((0,-.2,.2),1.08,(0,0,0)); [torus((0,-.3,.01),r,.015,mat("#e9f7f7"),seg=60).__setattr__("scale",(1,.8,1)) for r in(1.75,2.05)]
    b=ball((0,3.0,6.4),(2.0,.05,.9),mat("#bfe6ff",emit=1.0)); [cloud(x,2.8,z,s,mat("#fff",emit=.3),i) for i,(x,z,s) in enumerate(((-.7,6.25,.5),(.7,6.5,.45)))]
    tube([(1.35,1.0,7.2),(1.35,1.0,4.6)],.035,mat("#c9a35c"),smooth=False); lathe([(.3,0),(.42,.55),(.38,.55),(.27,.06),(.01,.06)],mat("#9a6236",vary=.2),(1.35,1.0,3.85)); torus((1.35,1.0,4.4),.4,.03,mat("#5b3a1c"),(90,0,0),arc=180); [torus((1.35,1.0,3.85+h),r,.02,gold("#c9a35c")) for h,r in((.12,.33),(.45,.41))]
def cow():
    field("#bfe07c",((0,"#e4eef8"),(.5,"#f5f9fd"),(1,"#a0caee"))); willow(-2.7,3.2,1.9)
    with made() as g:
        critter("#fffaf2","#ffffff","side","#ffc9c4",(.55,.36,.4),"#ffc9bd",nose=None,tail=False,limb="#fffaf2",smooth_=True); k=mat("#2b2422",rough=.6)
        [ball((d*.26,-1.36,3.05),(.09,.05,.07),mat("#b86a62")) for d in(-1,1)]; [tube([(d*.6,0,4.2),(d*.95,0,4.5),(d*1.0,-.1,4.95)],[.16,.12,.02],glaze("#f1dfb5")) for d in(-1,1)]; [ball(p,s,k) for p,s in(((.62,-.72,3.75),(.55,.42,.5)),((-1.0,.15,2.0),(.35,.6,.5)),((.95,.4,1.3),(.35,.6,.6)),((-.7,.3,.9),(.6,.5,.3)))]; [ball((d*.55,-.95,.0),(.3,.35,.2),k) for d in(-1,1)]; ball((.52,-1.13,3.5),(.24,.12,.26),mat("#fff")); ball((.52,-1.22,3.5),(.16,.1,.18),glaze(EYE)); ball((.47,-1.3,3.58),.045,mat("#fff",emit=3)); torus((0,-.05,2.45),.95,.08,mat("#d8322a")); lathe([(.24,0),(.2,.2),(.08,.32)],gold(),(0,-1.05,2.05)); tube([(-.5,-1.35,2.72),(-.1,-1.45,2.62),(-.75,-1.5,2.45)],[.03,.02],mat("#8fc050"))
    g.place((1.0,.6,0),(0,0,-20),.95)
    person((-1.25,-.7,0),.88,"#4f7fc4","#fff",style="bun",arms=((-.75,1.0,-.75),(.8,1.05,-.75)),rot=(0,0,26)); w=mat("#8a3a1e",rough=.25,coat=.8,vary=.2)
    with made() as q: o=slab([(-1.3,-.2),(-.5,-.24),(.5,-.28),(1.3,-.26),(1.36,0),(1.3,.26),(.5,.28),(-.5,.24),(-1.3,.2)],.16,w,bevel=.05); o.rotation_euler=rad(-90,0,0); [tube([(-1.25,-.18+.06*i,.12),(1.2,-.2+.066*i,.12)],.008,mat("#fffbe6",emit=.2),smooth=False,res=1) for i in range(7)]; [box((x,0,-.35),(.1,.45,.6),w) for x in(-.9,.9)]
    q.place((-1.1,-1.55,.78),(14,0,8),.82); n=mat("#3f6fc0",coat=.5,rough=.3)
    for x,z,s,r in((-.6,3.9,.34,8),(.15,4.7,.28,-8),(-1.3,4.9,.3,0),(-.4,5.7,.24,10),(.9,5.6,.22,-6)):
        with made() as m_: ball((0,0,0),(.38,.16,.27),n,(0,-20,0)); tube([(.33,0,.08),(.33,0,1.5)],.05,n,smooth=False); tube([(.33,0,1.5),(.62,0,1.25),(.75,0,.85)],[.1,.09,.02],n)
        m_.place((x,-.6,z),(0,r,0),s*1.25)
    [flower((x,y,h),.17,mat(R.choice(["#fff","#ffd0dc","#ffe28a"]),sss=.4),mat("#f7b52b"),6,(45,0,0),20,.32) for x,y,h in [(R.uniform(-2.6,2.6),R.uniform(-2.0,-1.0),R.uniform(.12,.3)) for _ in range(26)]]
def lamb(loc,s,rot):
    w=mat("#fffaf0",rough=1,sss=.5); f=clay("#f0d2b4")
    with made() as g:
        for i in range(90): a=i*2.39996; z=1-2*(i+.5)/90; r=math.sqrt(1-z*z); ball((math.cos(a)*r*1.1,math.sin(a)*r*1.0+.5,1.5+z*.95),R.uniform(.28,.38),w,seg=12)
        for i in range(18): a=i*2.4; z=.2+.8*(i/18); r=math.sqrt(1-z*z); ball((math.cos(a)*r*.7,math.sin(a)*r*.55-.45,2.75+z*.55),R.uniform(.2,.28),w,seg=12)
        fuse([ball((0,-.75,2.55),(.68,.55,.7)),ball((0,-1.1,2.3),(.4,.32,.32)),ball((-.9,-.6,2.6),(.36,.13,.19),rot=(0,-25,0)),ball((.9,-.6,2.6),(.36,.13,.19),rot=(0,25,0))],f,.045,6); eyes(.33,-1.22,2.7,.115); ball((0,-1.42,2.38),(.1,.05,.07),glaze("#c9776b")); [ball((d*.47,-1.1,2.42),(.12,.06,.08),mat("#ff9d92")) for d in(-1,1)]; [tube([(d*.45,-.2,.8),(d*.45,-.3,.08)],.17,f,smooth=False) for d in(-1,1)]; [ball((d*.45,-.34,.08),(.19,.22,.11),mat("#5b4034")) for d in(-1,1)]
    return g.place(loc,rot,s)
def sheep():
    field("#b9dc78",((0,"#e2edf7"),(.5,"#f4f9fd"),(1,"#9ccbef"))); wd=mat("#c08a55",vary=.2,rough=.7)
    for i in range(12):
        x=-3.2+.58*i
        if i in(6,): continue
        y=-.65; box((x,y,.95),(.26,.12,1.9),wd,(0,R.uniform(-3,3),0),bevel=.04); lathe([(.17,0),(.01,.2)],wd,(x,y,1.88),(0,0,45),seg=4,smooth=False)
    [box((-1.75,-.55,z),(3.6,.09,.17),wd,(0,R.uniform(-1,1),0),bevel=.03) for z in(.6,1.4)]; [box((2.1,-.55,z),(2.6,.09,.17),wd,bevel=.03) for z in(.6,1.4)]; n=mat("#f2c98f",rough=.6); box((.35,-.82,.95),(.3,.12,1.95),n,(0,7,0),bevel=.04); [box((.3,-.9,z),(1.5,.08,.2),n,(0,r,0),bevel=.03) for z,r in((.75,-9),(1.3,6))]; [ball((x,-.97,z),.04,mat("#889",metal=1,rough=.3)) for x,z in((-.2,.67),(.75,.83),(-.2,1.35),(.8,1.25))]
    lamb((-1.55,1.4,0),1.0,(0,0,14)); lamb((1.75,1.7,0),1.0,(0,0,-16)); lamb((.1,3.2,0),1.05,(0,0,4)); 
    def hat(): lathe([(1.0,0),(.52,.28),(.02,.62)],mat("#e0b964",vary=.2,vscale=9),(0,.02,3.05),smooth=False)
    person((1.5,-1.7,0),.62,"#4f7fc4","#fff",style="none",arms=((-1.15,2.0,-.2),(.9,1.0)),extra=hat,belt="#8a5a34"); tube([(.82,-1.85,1.2),(.7,-1.95,1.95)],.05,mat("#8a5a34"),smooth=False); box((.7,-1.95,1.98),(.5,.2,.2),mat("#7d8794",metal=1,rough=.3),(0,8,0),bevel=.03)
    tree(-2.4,6,0,1.9); tree(2.6,7,0,2.0,"#9ccc62"); [cloud(x,10,z,s,None,i) for i,(x,z,s) in enumerate(((-1.5,6.2,1.2),(2.0,6.7,1.1)))]; [flower((x,y,h),.17,mat(R.choice(["#fff","#ffd0dc","#ffe28a"]),sss=.4),mat("#f7b52b"),6,(45,0,0),20,.32) for x,y,h in [(R.uniform(-2.6,1.0),R.uniform(-2.0,-1.1),R.uniform(.12,.3)) for _ in range(22)]]
def koi(loc,rot,s,c1,c2):
    m=mat(c1,color2=c2,vscale=1.1,rough=.2,coat=1,sss=.25,emit=.12); f=mat(c2 if c2!="#ffffff" else c1,rough=.3,sss=.5,emit=.2,alpha=.9)
    with made() as g:
        fuse([ball((0,0,0),(1.15,.42,.5)),ball((-.75,0,.02),(.62,.4,.42)),ball((.9,0,0),(.6,.2,.28))],m,.04,7); [ball((-1.05,d*.31,.14),.085,glaze(EYE)) for d in(-1,1)]; [ball((-1.08,d*.37,.18),.025,mat("#fff",emit=3)) for d in(-1,1)]; ball((-1.33,0,-.05),(.09,.12,.07),mat("#ffb0a0")); [tube([(-1.28,d*.12,-.08),(-1.45,d*.22,-.25)],[.03,.006],m) for d in(-1,1)]
        for a in(50,25,-5,-32): p=petal(1.05,.2,f,.2,.5); p.location=(1.25,0,0); p.rotation_mode="QUATERNION"; p.rotation_quaternion=Vector((math.cos(math.radians(a)),R.uniform(-.2,.2),math.sin(math.radians(a)))).to_track_quat("Y","X")
        for x,L,a in((-.3,.55,75),(0,.62,60),(.35,.5,45)): p=petal(L,.2,f,.1,.5); p.location=(x,0,.42); p.rotation_mode="QUATERNION"; p.rotation_quaternion=Vector((math.cos(math.radians(a)),0,math.sin(math.radians(a)))).to_track_quat("Y","X")
        for d in(-1,1): p=petal(.75,.22,f,.2,.5); p.location=(-.45,d*.36,-.2); p.rotation_mode="QUATERNION"; p.rotation_quaternion=Vector((.6,d*.9,-.45)).to_track_quat("Y","Z")
    return g.place(loc,rot,s)
def fishwater():
    sky([(0,"#06263f"),(.5,"#0f5a78"),(1,"#2fa0ac")],"#58b0c0",.45); lamp((-1,-3,14),2600,"#d6fff8",3,(0,0,2)); lamp((6,-8,5),500,"#a8e8ff",4); lamp((-6,5,4),600,"#ffc890",3); view(dof=.5)
    koi((.1,-.2,3.55),(0,14,-12),1.5,"#ff7a2a","#ffffff"); koi((-.5,1.6,1.6),(0,-16,160),.95,"#ffffff","#ff4a3a"); koi((1.3,3.2,5.4),(0,10,8),.7,"#ffc23d","#ff8a2a")
    ray=mat("#bffcf4",emit=.5,alpha=.07); [(lambda o:(setattr(o,"visible_shadow",False)))(slab([(x,7.5),(x+.5,7.5),(x+1.9+w,-1),(x+.6,-1)],.01,ray,(0,3+i*.4,0),bevel=0)) for i,(x,w) in enumerate(((-3.0,.4),(-1.8,.2),(-.7,.6),(.6,.3),(1.6,.5)))]
    b=ball((0,0,0),1,mat("#dffcff",rough=.02,coat=1,emit=.35,alpha=.5),seg=20); sprinkle(b,70,(-2.6,2.6),(-2,3),(.1,6.4),(.03,.13),False); ground(mat("#1c5a5f",vary=.3),-.6,.3,.7); 
    for i in range(34): x=R.uniform(-3,3); y=R.uniform(-1,4); h=R.uniform(1.0,3.2)*(1 if abs(x)>1.2 else .5); c=R.choice(["#2f9a6a","#3fb07a","#1f7a6a"]); tube([(x,y,-.6),(x+.15,y,h*.3-.4),(x-.15,y,h*.65-.4),(x+R.uniform(-.3,.3),y,h-.4)],[.05,.1,.09,.01],mat(c,rough=.4,sss=.3,emit=.08))
    lm=mat("#3f9a62",rough=.5,emit=.15,sss=.4); [cyl((x,y,6.35),r,.04,lm,seg=30,bevel=.01) for x,y,r in((-2.0,1,.75),(-.8,2.5,.6),(2.1,.5,.8))]; [tube([(x,y,6.3),(x+.1,y,3),(x-.1,y,-.6)],.025,lm) for x,y in((-2.0,1),(2.1,.5))]; [flower((x,y,6.0),.4,mat("#ff9dc0",sss=.4,emit=.25),mat("#ffd24a"),8,(40,0,0),35,.3,2) for x,y in((-1.3,0),)]
    st=mat("#4f8088",rough=.8,vary=.2); [ball((x,y,-.45),(r*1.3,r,r*.7),st) for x,y,r in((-1.8,-1.2,.4),(1.7,-1.4,.5),(.6,-1.6,.25),(-.7,-1.5,.3))]; motes(40,"#bffff0",6,(.01,.03))
def tigerfox():
    sky([(0,"#1a2a1e"),(.5,"#2a4a3a"),(1,"#101a30")],"#7ab09a",.35); night(850,"#dff0e0",1300,"#ffb060"); view(dof=.5); ground(mat("#2f5236",vary=.35),0,.1); grass(240,(-3,3),(-1.6,5),0,(.2,.55),mat("#5a9a4a",sss=.2)); [bamboo(x,y,8,r,0,glaze("#4f8a45",vary=.3),8,i,mat("#458a45",sss=.2)) for i,(x,y,r) in enumerate(((-2.4,3.2,.18),(2.5,3.0,.19),(-1.2,6,.16),(1.4,6.5,.16),(.2,8,.15)))]; ball((-1.5,24,8.0),1.5,mat("#fff1c4",emit=1.7))
    with made() as g:
        critter("#e8862a","#ffeccc","round","#fbd7c0",n=1.1,eye=.0001); k="#1c100c"
        for d in(-1,1): ball((d*.52,-1.08,3.5),(.2,.12,.18),glaze("#ffe04a",emit=1.2)); ball((d*.5,-1.17,3.5),(.06,.05,.14),glaze(EYE)); tube([(d*.95,-.92,3.85),(d*.55,-1.1,3.78),(d*.2,-1.12,3.58)],[.03,.09,.04],mat(k))
        [ (lambda t:fur(t,k,.05,600,10))(tube(p,[.02,.09,.02],None,res=3)) for d in(-1,1) for p in([(d*1.42,-.2,3.6),(d*1.16,-.68,3.57),(d*.8,-.97,3.6)],[(d*1.42,-.2,3.2),(d*1.14,-.7,3.17),(d*.78,-.98,3.2)],[(d*1.12,.3,2.1),(d*.98,-.35,2.05),(d*.75,-.55,2.1)])]; [ (lambda t:fur(t,k,.05,600,10))(tube([(-l,-.75-(4.42-z)*.6,z+.02),(0,-.83-(4.42-z)*.65,z-.02),(l,-.75-(4.42-z)*.6,z+.02)],[.03,.08,.03],None,res=3)) for z,l in((4.42,.34),(4.17,.28))]
    g.place((.35,1.6,0),(0,0,-4),1.32)
    with made() as f: critter("#ff7a2e","#fff4e4","point","#3a2018",(.4,.26,.32),"#fff4e4",nose="#1c100c",tail=False,n=.8,limb="#ff7a2e",headw=.95); t=fuse([tube([(.7,1.2,.4),(1.8,1.0,.6),(2.3,.7,1.8),(1.9,.6,3.0)],[.28,.5,.5,.12])],None); fur(t,"#ff7a2e",.14,2600,12); t=fuse([ball((1.98,.6,2.85),(.3,.3,.42))],None); fur(t,"#fff4e4",.12,900,12); lathe([(.4,0),(.44,.1),(.4,.18)],gold(),(0,-.1,4.4)); [lathe([(.1,0),(.01,.35)],gold(),(math.cos(a)*.38,-.1+math.sin(a)*.38,4.52)) for a in [i*1.0472 for i in range(6)]]
    f.place((-.9,-.95,0),(0,0,10),.56); motes(44,"#ffd27a",10)
def dragoneyes():
    sky([(0,"#fff2cc"),(.5,"#ffe6a8"),(1,"#f3bb5c")],"#ffeecb",.88); lamp((-6,-8,10),1150,"#fff3da",3); lamp((6,6,8),1100,"#ffd48c",4); view(dof=.5); g=gold(); sk=mat("#d9361f",rough=.28,metal=.3,coat=.8,vary=.3,vscale=5); be=mat("#ffe09a",rough=.35,metal=.4)
    box((0,3.6,3),(9,.2,11),mat("#fdeec6",rough=.95,vary=.05),bevel=0); fr=mat("#a8542a",coat=.4,rough=.35); [box((0,3.4,z),(4.6,.16,.14),fr) for z in(6.3,-.2)]; [box((x,3.4,3.05),(.14,.16,6.5),fr) for x in(-2.3,2.3)]; [ (torus((x,3.42,z),.34,.03,mat("#e8b860"),(90,0,0)),torus((x+.4,3.42,z-.12),.24,.03,mat("#e8b860"),(90,0,0))) for x,z in((-1.6,5.6),(1.2,5.9),(-1.7,1.2),(1.3,.5),(.0,.9))]
    pts=[(.35,-.6,3.7),(1.3,.4,4.6),(2.1,1.4,3.9),(1.4,1.9,2.6),(-.2,1.5,2.3),(-1.7,1.6,2.9),(-2.0,2.4,4.3),(-.9,3.0,5.2),(.2,3.3,5.6)]; serpent(pts,.5,sk,be,g,mane="#ffb02e"); dragonhead((-.2,-1.0,3.65),1.18,sk,g,(6,0,16),"#ffb02e")
    for x,y,z,s in((1.75,.6,3.1,1),):
        tube([(x,y,z),(x+s*.4,y-.5,z-.35),(x+s*.2,y-.9,z-.6)],[.22,.14,.11],sk); [tube([(x+s*.2,y-.9,z-.6),(x+s*.2+k*.18,y-1.15,z-.56),(x+s*.2+k*.26,y-1.22,z-.84)],[.08,.06,.008],g) for k in(-1,0,1)]
    from arts import onebrush; onebrush((1.05,-2.35,3.75),(20,50,0),.72,"#8a5a34","#17120f","#d8322a"); lt=mat("#fffbe0",emit=4); [tube([(.32+math.cos(a)*.35,-1.9,4.12+math.sin(a)*.35),(.32+math.cos(a)*.75,-1.9,4.12+math.sin(a)*.75)],[.03,.003],lt,smooth=False,res=2) for a in [i*.785 for i in range(8)]]
    cm=mat("#fff7e2",rough=.9,sss=.5); [cloud(x,y,z,s,cm,i) for i,(x,y,z,s) in enumerate(((-1.9,-.6,.3,1.2),(1.8,-.8,.2,1.3),(0,-1.1,-.1,1.3),(-2.2,.6,5.9,.7),(2.2,.4,5.7,.75)))]; k=mat("#1d1714",rough=.3); [ball((R.uniform(-2.4,2.4),R.uniform(-2,1),R.uniform(.5,6)),R.uniform(.02,.06),k,seg=10) for _ in range(20)]; motes(40,"#fff0a8",5)
