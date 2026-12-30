from kit import *
from kit import _obj
import kit
from food import bowl,dish,steam
from places import willow,tree,pavilion
from zodiac import peach
from festivals import confetti,redsky,firework
FAM="festivals"; ORDER="birthday reunion qingming chongyang skylantern dragondance".split()
def birthday():
    sky([(0,"#ffe1ea"),(.5,"#fff1f3"),(1,"#ffc4d6")],"#fff6f8",.9); day(1050); view(dof=.45,pitch=12,cz=2.6,height=6.8); ground(mat("#f9c9d6",rough=.6,vary=.05),0); lathe([(1.0,0),(.35,.12),(.3,.45),(1.9,.62),(2.1,.72),(1.95,.72),(.01,.68)],glaze("#fffdf8"),(0,.9,0)); torus((0,.9,.71),2.07,.03,gold())
    c1=mat("#fff4e2",rough=.5,sss=.5); c2=mat("#ff9fb6",rough=.35,sss=.5,coat=.3); z=.72
    for r,h in((1.65,1.05),(1.15,.85)):
        cyl((0,.9,z+h/2),r,h,c1,bevel=.09); cyl((0,.9,z+h-.03),r*1.02,.14,c2,bevel=.06)
        n=int(r*13)
        for i in range(n): a=6.283*i/n; L=R.uniform(.15,.5); tube([(math.cos(a)*r*1.0,.9+math.sin(a)*r,z+h-.02),(math.cos(a)*r*1.03,.9+math.sin(a)*r*1.03,z+h-.08),(math.cos(a)*r*1.02,.9+math.sin(a)*r*1.02,z+h-L)],[.07,.08,.075],c2,res=3); ball((math.cos(a)*r*1.02,.9+math.sin(a)*r*1.02,z+.05),.09,c2,seg=12)
        z+=h
    for i in range(7):
        a=i*.898; x,y=math.cos(a)*.75,.9+math.sin(a)*.75; col=["#5fb8e8","#ffd23d","#ff7f6a","#8fd06a","#b48ae0"][i%5]; tube([(x,y,z),(x,y,z+.62)],.055,mat(col,rough=.4),smooth=False); [torus((x,y,z+.12+.14*k),.057,.014,mat("#fff"),(14,0,0),seg=12) for k in range(4)]; lathe([(.01,0),(.07,.07),(.05,.18),(.004,.32)],mat("#ffb42a",emit=4),(x,y,z+.66))
    pc=[(-.35,.55),(.38,.6),(0,1.15)]; [peach((x,y,z+.02),.36) for x,y in pc]; text("生日快乐",(0,-.79,1.24),.34,mat("#d8203f",rough=.4),depth=.02)
    with made() as g: critter("#f2a552","#fff6ea","point","#fbd3c0",(.4,.3,.3),"#fff6ea",nose="#d8655a",n=.4,smooth_=True); lathe([(.62,0),(.3,.8),(.02,1.35)],mat("#5fb8e8",rough=.5),(0,-.05,4.25),smooth=False); [torus((0,-.05,4.4+.3*i),.52-.14*i,.05,mat("#ffd23d")) for i in range(3)]; ball((0,-.05,5.65),.2,mat("#ff7f6a",rough=.9))
    g.place((-1.75,-1.2,0),(0,0,16),.36)
    for x,y,z_,c in((-2.0,3,5.2,"#ff7f9a"),(-1.3,3.6,6.0,"#ffd23d"),(2.0,3,5.4,"#5fb8e8"),(1.35,3.6,6.2,"#b48ae0"),(2.5,2.6,4.3,"#8fd06a")): ball((x,y,z_),(.5,.5,.6),glaze(c,rough=.1)); lathe([(.06,0),(.02,.1)],glaze(c),(x,y,z_-.68)); tube([(x,y,z_-.65),(x+.1,y,z_-1.8),(x*.8,y,z_-3.5)],.01,mat("#fff"))
    for x,y,c,s in((1.75,-1.35,"#7fc4ee",.42),(1.25,-1.85,"#ffd98a",.3)): box((x,y,s),(s*2,s*2,s*1.7),mat(c,rough=.5),(0,0,18),bevel=.03); box((x,y,s),(s*2.03,.09,s*1.73),mat("#ff6f8a"),(0,0,18),bevel=.01); [torus((x+d*.13,y,s*1.9+.08),.13,.04,mat("#ff6f8a"),(90,0,18+d*20)) for d in(-1,1)]
    confetti(60)
def reunion():
    sky([(0,"#ffd9c2"),(.5,"#ffeedd"),(1,"#ffc9b0")],"#fff3e8",.9); day(1000); view(dof=.35,pitch=33,cz=1.75,height=7.0); ground(mat("#e9a883",rough=.6,vary=.08),0); wd=mat("#9a3f24",rough=.3,coat=.5,vary=.15); X,Y=0,.6; lathe([(.6,0),(.35,.4),(.4,1.0)],wd,(X,Y,0)); cyl((X,Y,1.05),2.25,.14,wd); cyl((X,Y,1.14),2.12,.03,mat("#d8322a",rough=.6)); torus((X,Y,1.15),2.13,.03,gold())
    for i,(rb,hr,st,fem,s) in enumerate((("#3f74c9","#1c1512","bun",False,.62),("#8a5fc0","#d8d4cc","bun",True,.6),("#5f8f6a","#d8d4cc","bun",False,.62),("#f08fa8","#1c1512","lady",True,.62),("#f2b13d","#1c1512","twin",False,.5),("#4fb0b8","#1c1512","twin",True,.48))):
        a=math.radians((205,150,112,68,30,-25)[i]); x,y=X+math.cos(a)*2.55,Y+math.sin(a)*2.15; face=math.degrees(math.atan2(Y-3.5-y,X-x))+90; person((x,y,.15),s,rb,"#fff",hair=hr,style=st,female=fem,arms=((-.9,1.7,-.6),(.9,1.7,-.6)),rot=(0,0,max(-38,min(38,face))),beard="#e8e4dc" if i==2 else None)
    T=1.16
    def plate(x,y,r,f,c="#fdfaf2",b="#2f63bd"):
        with made() as g: dish(0,0,r,c,b); f()
        g.place((X+x,Y+y,T))
    def fish(): fuse([ball((0,0,.32),(.42,.17,.14)),ball((-.32,0,.32),(.16,.13,.12)),slab([(.3,0),(.62,.2),(.55,0),(.62,-.2)],.06,None,(0,0,.32),(-90,0,0),bevel=.01)],mat("#c9642c",rough=.2,coat=1,color2="#a5431a"),.025,4); ball((-.38,-.1,.38),.03,glaze(EYE)); [torus((R.uniform(-.3,.3),R.uniform(-.12,.12),.47),.05,.02,mat("#6cc04a"),(R.uniform(-40,40),0,0),seg=10) for _ in range(9)]
    def dumps(): d=mat("#fffaf0",rough=.35,sss=.6,coat=.3); [fuse([ball((x,y,.3),(.19,.11,.12)),ball((x,y,.37),(.17,.05,.09))],d,.02,4) for x,y in((-.22,-.12),(.2,-.15),(0,.14),(-.32,.16),(.33,.12))]
    def greens(): [ (lambda o:(setattr(o,"location",(0,0,.25)),setattr(o,"rotation_euler",rad(35+R.uniform(-15,25),0,i*24))))(petal(.5,.24,mat("#63b24a",sss=.3),.3,.5)) for i in range(15)]
    def meat(): m=mat("#b8451c",rough=.12,coat=1,sss=.4); [box((R.uniform(-.25,.25),R.uniform(-.25,.25),.3+.13*(i%3)),(.2,.2,.16),m,(R.uniform(-10,10),R.uniform(-10,10),R.uniform(0,90)),bevel=.03) for i in range(12)]
    def orange(): [ball((x,y,z),.19,mat("#ff9a24",rough=.45,sss=.3,bump=.1,bscale=40)) for x,y,z in((-.18,-.12,.33),(.2,-.1,.33),(0,.2,.33),(0,0,.62))]
    plate(0,-.95,.7,fish); plate(-1.2,-.2,.55,dumps); plate(1.2,-.2,.55,meat); plate(-.65,.85,.5,greens); plate(.75,.85,.5,orange); lathe([(.3,0),(.5,.15),(.62,.4),(.58,.4),(.01,.2)],gold("#e5a24a",rough=.28),(X,Y+.05,T)); cyl((X,Y+.05,T+.33),.54,.03,glaze("#e8883a",rough=.05),bevel=0); steam(X,Y+.1,T+.5,3,.8)
    [kit.lantern((x,3.4,z),s,"#ef3b22",.9) for x,z,s in((-2.2,5.0,.5),(2.2,5.0,.5),(0,5.9,.45))]; confetti(34)
def qingming():
    sky([(0,"#dbe9d8"),(.5,"#eef5ec"),(1,"#a9cbd6")],"#f6faf4",.88); day(950,warm="#fbfff4"); view(dof=.4,pitch=9,cz=2.8); hill=lambda x,y:.9*math.exp(-((x+2.6)**2+(y-7)**2)/14)+1.4*math.exp(-((x-3)**2+(y-10)**2)/18)+.03*y; gm=mat("#9fcf78",vary=.25,vscale=1.2); ground(gm,0,.12,.4,fn=hill); grass(260,(-3,3),(-1.5,6),0,(.18,.45),mat("#8cc05c",sss=.25)); [peak(x,y,h,w,mat(c,rough=1),x+5,1.1,.28) for x,y,h,w,c in((-4,20,4.8,6,"#b5d2bd"),(4,22,6,7,"#a3c5b8"))]; mist(13,1.8,4,"#f0f6ee",.85); mist(7,1.0,2.2,"#f4f8f0",.4)
    slab([(-.9,0),(.9,0),(.42,1.0),(.12,1.0)],.01,mat("#e0cfa2",rough=.9),(0,0,0),bevel=0).scale=(1,.001,.001)
    for i in range(26): t=i/25; x=.35*math.sin(t*5)+.2*t; y=-2.2+t*9; cyl((x,y,hill(x,y)+.06),.42*(1-.55*t),.1,mat("#dccfae",vary=.15,rough=.9),seg=20,bevel=.03).scale=(1.2,.8,1)
    willow(-2.35,1.0,1.9,"#9ccb62"); willow(2.75,3.4,1.8,"#a9d470"); um=__import__("nature").umbrella
    person((-.45,-.7,.05),.62,"#5f8fb8","#fff",style="bun",arms=((-1.0,1.2),(.75,2.0,-.5)),rot=(0,0,8)); person((.6,-.55,.05),.58,"#f3f3ee","#cfe0c8",style="lady",female=True,arms=((-.7,1.3),(1.05,1.6,-.6)),rot=(0,0,-10)); um(.12,-.6,3.35,.72,"#f2d9a0",(-6,0,0),16,c2="#c9883a"); [flower((1.25+R.uniform(-.12,.12),-.95+R.uniform(-.1,.1),1.05+R.uniform(-.05,.12)),.17,mat(c,sss=.4),mat("#ffd24a"),7,(40,0,0),15) for c in("#fff","#ffe28a","#fff","#ffd9e4","#fff","#ffe28a")]
    d=lathe([(.01,-.12),(.075,-.09),(.095,0),(.06,.12),(.01,.34)],mat("#e6f6ff",rough=.03,coat=1,emit=.2)); [copy(d,(R.uniform(-2.8,2.8),R.uniform(-3,4),R.uniform(.2,6.5)),(0,0,0),R.uniform(.22,.5)) for _ in range(110)]; d.hide_render=True
    for _ in range(46): x,y=R.choice([-1,1])*R.uniform(.9,2.6),R.uniform(-1.9,2.5); flower((x,y,hill(x,y)+R.uniform(.15,.35)),R.uniform(.12,.2),mat(R.choice(["#fff","#ffd0dc","#ffe28a","#cfd8ff"]),sss=.4),mat("#f7b52b"),6,(45,0,0),20)
    with made() as s_: K=mat("#26304a",rough=.4); fuse([ball((0,0,0),(.32,.13,.13)),ball((-.3,0,.06),(.13,.11,.11))],K,.02,4); [slab([(0,0),(.25,.45),(.65,.6),(.35,.1)],.02,K,(-.05,0,.02),(0,0,d*40),(1,d,1),bevel=.004) for d in(-1,1)]; [slab([(.25,0),(.75,d*.14),(.3,.05)],.02,K,(0,0,0),bevel=.004) for d in(-1,1)]; ball((-.3,-.08,.0),(.08,.06,.06),mat("#d8553a"))
    s_.place((.9,.5,5.2),(0,18,0),.9); clone(s_,(-.2,1.5,5.7),(0,10,20),.7)
def chongyang():
    sky([(0,"#ffe4b8"),(.5,"#fff4dd"),(1,"#a9cfe8")],"#fff8e8",.88); day(1050); view(dof=.45,pitch=9,cz=2.8); ground(mat("#d9c27a",vary=.25,vscale=1.1),0,.08); [peak(x,y,h,w,mat(c,color2=d,vscale=.8,rough=1),x+5,1.15,.32) for x,y,h,w,c,d in((-3.2,12,5.6,5,"#e8a45a","#c9b86a"),(3.6,15,6.6,6,"#e0b56a","#d9854a"),(0,24,7.5,9,"#f0d3a0","#e8c28a"))]; mist(9,1.4,3.4,"#fff2d6",.75); pavilion((1.75,9,3.0),.62,"#4f8f7a"); [cyl((1.75-.35*i,8.4-.6*i,2.6-.42*i),.5,.1,mat("#e6e0d2"),seg=14) for i in range(7)]
    tree(-2.5,2.4,0,1.75,"#e2552c"); tree(2.7,3.2,0,1.8,"#f0a03a")
    def mum(loc,s,c,c2,rot=(35,0,0)):
        with made() as g:
            m=mat(c,sss=.4,rough=.55); m2=mat(c2,sss=.4,rough=.55)
            for L,(n,o_,l,cu) in enumerate(((22,2,1.0,.55),(20,24,.92,.5),(18,44,.8,.5),(14,62,.62,.45),(10,78,.42,.4))):
                for i in range(n): p=petal(l*R.uniform(.9,1.08),.085,m if L<3 else m2,cu,.4); p.rotation_euler=(math.radians(o_+R.uniform(-6,6)),0,6.283*(i+L*.5)/n)
        g.place(loc,rot,s)
    lf=mat("#5f9a4c",rough=.5,sss=.2,vary=.2)
    for x,y,pc,c,c2 in((-1.75,-1.35,"#4f7fb5","#ffc62e","#ffe27a"),(1.8,-1.3,"#c9603f","#ff8a5c","#ffc07a"),(0.05,-1.85,"#e8e2d4","#fff6e0","#ffe9a0")):
        lathe([(.3,0),(.42,.12),(.5,.5),(.54,.56),(.46,.56),(.01,.45)],glaze(pc),(x,y,0)); 
        for i in range(12): o=petal(.55,.2,lf,.2,.5); o.location=(x,y,.5); o.rotation_euler=rad(R.uniform(10,50),0,i*30)
        for dx,dz,s in((-.3,.95,.36),(.32,1.0,.35),(0,1.3,.42)): tube([(x,y,.4),(x+dx*.7,y-.02,dz-.1),(x+dx,y-.05,dz)],.03,lf); mum((x+dx,y-.08,dz),s,c,c2)
    person((-.55,.35,0),.78,"#8a5fa8","#fff",hair="#e6e2da",style="bun",arms=((-1.15,1.5,-.5),(.95,1.4)),beard="#f0ece4"); tube([(-1.5,-.05,0),(-1.47,-.08,1.25),(-1.3,-.1,1.42),(-1.18,-.1,1.25)],.045,mat("#8a5230",coat=.3)); person((.62,.15,0),.6,"#ff9a4a","#fff",style="twin",female=True,arms=((-1.0,1.6),(1.0,2.7)))
    p=petal(1,.5,mat("#e8803a",sss=.3),.3,.6); sprinkle(p,34,(-2.8,2.8),(-3,4),(.1,6),(.08,.16)); p.hide_render=True; g_=mat("#6a5a4a"); [tube([(x-.22*s,3,z+.1*s),(x-.08*s,3,z+.13*s),(x,3,z),(x+.08*s,3,z+.13*s),(x+.22*s,3,z+.1*s)],[.004,.02*s,.02*s,.004],g_,res=2) for x,z,s in((-1.2,5.5,1),(-.8,5.8,1),(-.4,5.6,1),(-1.6,5.2,1))]
def skylantern():
    sky([(0,"#e07a4a"),(.35,"#7a3a72"),(1,"#121642")],"#a07ab0",.38); night(900,"#e6dcff",1300,"#ff9a5a"); face_light(900,"#ffdcc0"); view(dof=.45,pitch=8,cz=2.85); stars(80); kit.water(color="#3a2f66",waves=.09,z=0); [peak(x,y,h,w,mat(c,rough=1),x+3,1.1,.3) for x,y,h,w,c in((-4,20,3.6,6,"#4a2f66"),(4,22,4.6,7,"#3d2a60"),(0,30,4.4,9,"#6a4078"))]; mist(14,.9,2.4,"#e88a6a",.35,60)
    def lan(x,y,z,s,r=0,e=2.2,w=None):
        with made() as g:
            lathe([(.5,0),(.62,.3),(.8,1.0),(.86,1.55),(.72,1.95),(.3,2.12),(.01,2.15)],mat("#ff9a3a",rough=.8,sss=.4,emit=e,grad=("z",z-.1*s,z+2.1*s,"#ffd98a")),seg=40); torus((0,0,.02),.5,.03,mat("#7a4a22")); [tube([(math.cos(a)*q*1.005,math.sin(a)*q*1.005,h) for q,h in((.5,0),(.62,.3),(.8,1.0),(.86,1.55),(.72,1.95),(.3,2.12))],.012,mat("#c9702a",emit=.8),res=1) for a in (0,1.57,3.14,4.71)]; ball((0,0,.05),(.14,.14,.12),mat("#fff0b0",emit=14)); 
            if w: text(w,(0,-.88,1.15),.42,mat("#8a1f12",emit=.15),(84,0,0),.004)
        g.place((x,y,z),(0,r,0),s)
    lan(-.05,.3,3.15,1.2,-4,1.7,"福"); lan(-1.85,1.5,4.2,.68,6,2.0,"乐"); lan(1.8,1.2,4.6,.72,-6,2.0,"安")
    for i in range(34): y=R.uniform(4,24); s=R.uniform(.35,.6); lan(R.uniform(-1,1)*(2.4+y*.16),y,R.uniform(1.2,7.4)+y*.07,s,R.uniform(-8,8),2.6)
    with made() as b: fuse([ball((0,0,.12),(1.35,.45,.24)),ball((1.25,0,.3),(.35,.16,.12)),ball((-1.25,0,.3),(.35,.16,.12))],mat("#6b3a2a",vary=.2),.045,4); person((-.42,0,.12),.5,"#4f7fd9","#fff",style="bun",arms=((-.9,2.6,-.2),(.9,2.9,-.2)),emit=.1); person((.48,0,.12),.48,"#ff8fb8","#fff",style="lady",female=True,arms=((-.9,2.9,-.2),(.9,2.6,-.2)),emit=.1)
    b.place((0,-.7,0),(0,0,6),1.05); glow((0,-.6,3.0),70,"#ffb056",.4)
    for x,y in((-2.0,-1.3),(1.9,-1.5),(-1.1,-2.1),(1.0,-2.3),(2.5,.6),(-2.6,.6)): flower((x,y,.08),.32,mat("#ff9dc0",sss=.4,emit=.25),mat("#ffd24a",emit=5),8,(0,0,0),40,.3,2)
    motes(34,"#ffc070",9)
def dragondance():
    sky([(0,"#fff0c4"),(.5,"#ffdf98"),(1,"#f0a84a")],"#ffeac4",.88); lamp((-6,-8,10),1150,"#fff3da",3); lamp((6,8,8),1200,"#ffcf88",4); face_light(150); view(dof=.5,pitch=8,cz=2.85); ground(mat("#eec274",rough=.7,vary=.1),0); g=gold(); sk=mat("#e8351f",rough=.3,coat=.7,sss=.15,color2="#c81f16",vscale=2.5); be=mat("#ffd24a",rough=.3,metal=.4,coat=.4)
    pts=[(2.35,2.6,3.3),(1.3,2.7,4.6),(-.2,2.4,5.35),(-1.6,2.0,4.6),(-1.75,1.4,3.4),(-.6,1.0,2.75),(.9,.9,3.0),(1.75,.6,3.9),(1.2,.1,4.75),(.45,-.35,4.65)]; sp,rr=serpent(pts[::-1],.42,sk,be,g,mane="#ffb52a"); dragonhead((.2,-.75,4.45),.98,sk,g,(6,0,-14),mane="#ffb52a",jaw=20); lf=mat("#ff8a2a",sss=.3)
    [tube([sp[-1],(sp[-1][0]+.3+.15*k,sp[-1][1],sp[-1][2]-.2+.3*k),(sp[-1][0]+.7,sp[-1][1],sp[-1][2]-.5+.45*k)],[.12,.1,.005],mat("#ffb52a"),res=3) for k in range(4)]
    w=mat("#a8571f",rough=.4,coat=.3); L=len(sp)
    for x,y,t,rb in((.15,-.55,.04,"#e2382c"),(1.55,.45,.2,"#ffb02e"),(-.35,1.0,.42,"#e2382c"),(-1.75,1.35,.58,"#ffb02e")):
        q=sp[int(t*L)]; person((x,y,0),.6,rb,"#fff6da",style="bun",arms=((-.35,2.2,-.8),(.4,2.8,-.8)),extra=lambda: torus((0,.02,3.0),.66,.07,mat("#ffd23d" if rb=="#e2382c" else "#e2382c",rough=.6),(6,0,0))); tube([(x+.02,y-.5,.9),(q[0],q[1]-.1,q[2]-.3)],.045,w,smooth=False)
    ball((-1.75,-1.3,4.3),.36,mat("#ffcf3a",rough=.15,coat=1,emit=.6)); [tube([(-1.75+math.cos(a)*.36,-1.3,4.3+math.sin(a)*.36),(-1.75+math.cos(a+.3)*.62,-1.3,4.3+math.sin(a+.3)*.62),(-1.75+math.cos(a+.7)*.8,-1.3,4.3+math.sin(a+.7)*.8)],[.13,.08,.005],mat("#ff6a2a",emit=.5),res=3) for a in [i*.785 for i in range(8)]]; person((-1.7,-1.0,0),.58,"#ffb02e","#fff",style="twin",arms=((-.9,1.4),(.15,2.95,-.5))); tube([(-1.62,-1.3,1.5),(-1.75,-1.3,3.95)],.035,w,smooth=False)
    firework(-1.7,9,6.6,1.3,"#ff7a3a","#fff0a0",emit=1.4); firework(1.9,9,6.9,1.2,"#ff5a3a","#ffd23d",emit=1.4); [kit.lantern((d*2.3,.8,5.6),.34,"#ef3b22",1.0) for d in(-1,1)]; confetti(60); motes(24,"#fff0a8",5)
