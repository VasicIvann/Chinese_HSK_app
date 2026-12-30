from kit import *
from kit import _obj
import kit
from places import tree,willow,pavilion
from nature import pine,umbrella
from food import bowl,dish,steam
from festivals import firework
FAM="cities"; ORDER="wuhan tianjin qingdao xiamen sanya nanjing guangzhou shenzhen hangzhou suzhou lhasa hongkong chengdu chongqing harbin xian beijing shanghai".split()
gl=lambda c,**k: mat(c,**{**dict(rough=.12,metal=.35,coat=.8),**k})
def tower(x,y,w,h,c,win="#fff2c9",e=1.0,d=None,lit=.5,cap=None):
    d=d or w; box((x,y,h/2),(w,d,h),gl(c),bevel=.03); m=mat(win,emit=e); n=max(2,int(w/.22))
    for k in range(int(h/.3)):
        for q in range(n):
            if R.random()<lit: box((x-w*.38+w*.76*q/(n-1),y-d/2-.006,.25+k*.3),(w*.1+.02,.01,.12),m,bevel=0)
    if cap=="spire": lathe([(w*.2,0),(.02,.35),(.01,.9)],gl(c),(x,y,h))
    if cap=="dome": ball((x,y,h),(w*.42,d*.42,w*.42),gl(c))
def birds(ps,c="#5a6f8c",y=1): [tube([(x-.22*s,y,z+.1*s),(x-.08*s,y,z+.13*s),(x,y,z),(x+.08*s,y,z+.13*s),(x+.22*s,y,z+.1*s)],[.004,.02*s,.02*s,.004],mat(c),res=2) for x,z,s in ps]
def boat(p,s,r,c="#8a5a36",sail=None,lan=False):
    with made() as b:
        fuse([ball((0,0,.12),(1.0,.32,.2)),ball((.9,0,.24),(.3,.12,.1)),ball((-.9,0,.24),(.3,.12,.1))],mat(c,vary=.2),.04,4)
        if sail: tube([(0,0,.2),(0,0,2.1)],.03,mat("#7a4a2a"),smooth=False); slab([(-.5,.45),(.75,.5),(.8,1.4),(.45,2.0),(-.35,1.85)],.03,mat(sail,sss=.3),bevel=.01); [tube([(-.48+.03*i,-.04,.55+.3*i),(.78-.05*i,-.04,.6+.31*i)],.018,mat("#fff0d0"),smooth=False,res=1) for i in range(5)]
        else: slab([(math.cos(math.pi*i/14)*.45,math.sin(math.pi*i/14)*.42) for i in range(15)],.45,mat("#d9b06a",vary=.25,vscale=9),(0,0,.25),bevel=.02)
        if lan: kit.lantern((.72,0,.6),.12,"#ff7a2a",4)
    return b.place(p,(0,0,r),s)
def palm(x,y,h,lean=.3,s=1):
    pts=[(x,y,0),(x+lean*.2,y,h*.35),(x+lean*.6,y,h*.7),(x+lean*1.2,y,h)]; tube(pts,[.16*s,.12*s,.1*s],mat("#a87a4c",vary=.3,vscale=8,rough=.9)); sp=spline(pts,8); [torus(q,.13*s,.02,mat("#8a5f38"),seg=14) for q in sp[2:-1:2]]; t=pts[-1]; lf=mat("#4fa04f",rough=.5,sss=.3,vary=.2)
    for i in range(11):
        a=6.283*i/11+.2; L=R.uniform(1.3,1.7)*s; sp2=[(t[0]+math.cos(a)*L*u,t[1]+math.sin(a)*L*u*.8,t[2]+.45*s*math.sin(u*2.4)-.75*s*u*u) for u in(0,.25,.5,.75,1)]; tube(sp2,[.03,.02,.008],lf,res=2)
        q=spline(sp2,4)
        for j in range(2,len(q)-1):
            for d in(-1,1): p=petal(.42*s*(1.15-j/len(q)),.09,lf,-.3,.5); dv=(Vector(q[j+1])-Vector(q[j-1])).normalized(); sd=dv.cross(Vector((0,0,1))).normalized()*d; p.location=q[j]; p.rotation_mode="QUATERNION"; p.rotation_quaternion=(dv*.7+sd+Vector((0,0,-.35))).to_track_quat("Y","Z")
    [ball((t[0]+math.cos(a)*.17*s,t[1]+math.sin(a)*.17*s-.03,t[2]-.12*s),.13*s,mat("#8a5a30",rough=.7)) for a in(0,2,4)]
def wuhan():
    sky([(0,"#ffe3e4"),(.5,"#fdf3f1"),(1,"#9fcbee")],"#fff6f6",.88); day(1050); view(dof=.45,pitch=9,cz=2.85); ground(mat("#a9cf80",vary=.2),0,.06); mist(11,1.4,3.2,"#fff2f2",.8); red=mat("#c8402c",rough=.4,coat=.3); rf=mat("#e8a52a",rough=.35,coat=.4); rg=mat("#c9831c",rough=.4); st=mat("#ece6d8",rough=.8); z=0
    [box((0,3.4,.12+.24*i),(4.4-.5*i,3.6-.4*i,.25),st,bevel=.02) for i in range(3)]; z=.72; [box((0,1.0+.22*i,.05+.1*i),(1.3,.26,.11),st,bevel=.008) for i in range(8)]
    for t,(w,h,rh) in enumerate(((2.9,.78,.3),(2.6,.62,.28),(2.3,.58,.28),(2.0,.55,.28),(1.7,.5,.75))):
        with made() as g: hall(w,w*.85,h,mat("#fbe6c0"),rf,rg,red,door=mat("#f0b060",emit=.35),rh=rh,over=.42,lift=.46,cols=5 if t<3 else 4)
        g.place((0,3.4,z)); z+=h+rh*.62
    lathe([(.14,0),(.2,.12),(.08,.28),(.14,.42),(.02,.8)],gold(),(0,3.4,z+.25)); box((0,1.95,2.95),(.75,.05,.26),mat("#1f3f8a"),bevel=.01); text("黄鹤楼",(0,1.91,2.95),.13,gold(),depth=.008)
    for d,x in((-1,-2.5),(1,2.5)): br=[]; branch((x*1.12,.4,0),(-d*.15,0,1),3.4,.2,mat("#6b4a40"),4,br,.32); [ball((p.x+R.uniform(-.2,.2),p.y+R.uniform(-.2,.2),p.z+R.uniform(-.1,.2)),R.uniform(.14,.3),mat(R.choice(["#ffb7cc","#ffc9d9","#ffa3bf"]),rough=.8,sss=.5),seg=10) for p in br for _ in range(2)]
    with made() as c: W=mat("#fff6d8",rough=.5,sss=.3); fuse([ball((0,0,0),(.6,.2,.2)),tube([(-.5,0,.05),(-.95,0,.25),(-1.25,0,.2)],[.1,.05])],W,.025,4); [slab([(-.25,0),(.3,0),(.5,.95),(.1,.75)],.02,W,(0,d*.1,.05),(d*38,0,0),bevel=.005,round_=True) for d in(-1,1)]; [tube([(.5,d*.05,0),(1.15,d*.06,-.06)],.018,mat("#2a2624"),smooth=False) for d in(-1,1)]; lathe([(.03,0),(.004,.25)],mat("#d8a04a"),(-1.32,0,.2),(0,-90,0)); slab([(.45,.06),(.95,.18),(.9,-.02),(.5,-.08)],.02,mat("#2a2624"),bevel=.004); ball((-1.27,0,.29),(.06,.05,.03),mat("#e2281c"))
    c.place((1.45,.2,5.35),(0,14,8),.72); kit.petals(46,"#ffa8c2")
def tianjin():
    sky([(0,"#ffe0c2"),(.5,"#fdf0e2"),(1,"#8fc0ea")],"#fff5ea",.88); day(1050); view(dof=.3,pitch=8,cz=2.85,height=7.1); kit.water(color="#6fa8cc",waves=.12,z=0); W=mat("#ffffff",rough=.35,coat=.4); X,Y,Z,r=0,4.0,3.75,2.25
    for y in(-.18,.18): torus((X,Y+y,Z),r,.055,W,(90,0,0),seg=100); torus((X,Y+y,Z),r*.8,.03,W,(90,0,0),seg=90)
    for i in range(24): a=6.283*i/24; tube([(X,Y,Z),(X+math.cos(a)*r,Y,Z+math.sin(a)*r)],.014,W,smooth=False,res=1); tube([(X+math.cos(a)*r,Y-.18,Z+math.sin(a)*r),(X+math.cos(a)*r,Y+.18,Z+math.sin(a)*r)],.02,W,smooth=False,res=1)
    cs=["#e8564a","#ffb52e","#4fb0e0","#6fc27a","#f08fb0","#9a7fd8"]; 
    for i in range(18): a=6.283*(i+.5)/18; x,z=X+math.cos(a)*(r+.2),Z+math.sin(a)*(r+.2); ball((x,Y-.02,z),(.17,.17,.2),glaze(cs[i%6],rough=.12)); torus((x,Y-.02,z),.175,.022,W)
    cyl((X,Y,Z),.24,.6,mat("#e8564a",coat=.6),(90,0,0)); [tube([(X+d*1.55,Y+q*.55,0),(X,Y+q*.3,Z)],.1,W,smooth=False) for d in(-1,1) for q in(-1,1)]; st=mat("#e9dfcc",rough=.7); box((0,Y-.2,.92),(9,1.5,.2),st,bevel=.03); [box((0,Y-.95,z),(9,.05,.05),W,bevel=0) for z in(1.12,1.32)]; [tube([(-3+.3*i,Y-.95,1.0),(-3+.3*i,Y-.95,1.32)],.018,W,smooth=False,res=1) for i in range(21)]
    for c in(-2.4,0,2.4): slab([(c+1.2*math.cos(math.pi*i/20),.0+.82*math.sin(math.pi*i/20)) for i in range(21)]+[(c+1.05*math.cos(math.pi*i/20),.68*math.sin(math.pi*i/20)) for i in range(20,-1,-1)],1.3,st,(0,Y-.2,0),bevel=.015)
    [tower(x,y,w,h,c,lit=.3) for x,y,w,h,c in((-2.7,8,.8,3.2,"#b9c9e6"),(-1.7,9,.7,2.6,"#e6cfc0"),(1.8,8.5,.8,3.0,"#c9c0e0"),(2.8,8,.8,3.8,"#a9c3e0"),(.6,10,.8,2.4,"#d6dcee"))]; [kit.cloud(x,14,z,s,None,i) for i,(x,z,s) in enumerate(((-2.8,7.2,1.3),(2.9,7.6,1.2)))]
    boat((-1.3,-.5,0),.75,12,"#ffffff"); boat((1.7,.6,0),.6,-170,"#e8564a")
    # goubuli buns and a twisted mahua, on the quay
    box((0,-2.2,-.15),(9,2.0,.6),mat("#d9c4a0",vary=.1,rough=.8),bevel=.03); mh=mat("#d98a35",rough=.35,coat=.4); [tube([(.55+.14*i,-1.75+.13*math.sin(i*.9+p),.36+.12*math.cos(i*.9+p)) for i in range(12)],[.08,.1,.1,.07],mh) for p in(0,2.1,4.2)]; from food import bun; cyl((-1.2,-1.8,.2),.75,.14,mat("#dcae66",vary=.25)); torus((-1.2,-1.8,.26),.75,.06,mat("#b98545")); [bun(x,y,.26,.3) for x,y in((-1.45,-1.7),(-.95,-1.72),(-1.2,-2.05))]; steam(-1.2,-1.6,.6,2,.6)
def qingdao():
    sky([(0,"#cfeaf4"),(.5,"#eff9fb"),(1,"#6fb8ea")],"#f6fcff",.9); day(1150); view(dof=.35,pitch=13,cz=2.75); kit.water(color="#4fb0d0",waves=.16,z=0); sd=mat("#f3dfb4",rough=.95,bump=.2,bscale=30); o=ball((0,-3.2,-.3),1,sd,seg=48); o.scale=(6,2.6,.45); fo=mat("#fff",rough=.6,sss=.5); [ball((x,-1.1+.42*math.cos(x*.55)+.09*math.sin(x*4),.03),(.1,.07,.04),fo,seg=8) for x in [-3+.1*i for i in range(61)]]
    st=mat("#e6dfd0",rough=.8,vary=.06); box((.35,2.2,.22),(.75,6.2,.3),st,bevel=.03); [box((.35+d*.36,-.7+.42*i,.48),(.06,.06,.24),st,bevel=.01) for d in(-1,1) for i in range(14)]; [tube([(.35+d*.36,-.75,.58),(.35+d*.36,4.8,.58)],.025,st,smooth=False) for d in(-1,1)]; cyl((.35,5.6,.25),1.5,.4,st,seg=40); red=mat("#c8402c",rough=.4,coat=.3); y_=mat("#f0b53a",rough=.35,coat=.4)
    for t,(r,h) in enumerate(((1.05,.85),(.8,.7))):
        z=.45+t*1.18; cyl((.35,5.6,z+h/2),r*.75,h,mat("#fff3d8"),seg=8); [cyl((.35+math.cos(a)*r,5.6+math.sin(a)*r,z+h/2),.05,h,red,seg=12,bevel=0) for a in [i*.7854+.39 for i in range(8)]]; lathe([(r*1.45,-.02),(r*1.05,.12),(r*.7,.42 if not t else .55),(.04,.42 if not t else 1.0)],y_,(.35,5.6,z+h),seg=8,smooth=False)
    lathe([(.1,0),(.14,.1),(.01,.45)],gold(),(.35,5.6,3.7)); gm=mat("#6fae5c",rough=1,vary=.25); hl=ball((-3.2,7,-.6),1,gm,seg=40); hl.scale=(3.0,2.4,2.9); h2=ball((3.9,8.5,-.6),1,gm,seg=40); h2.scale=(2.6,2,2.4); rr=mat("#d8512f",rough=.6,vary=.1)
    for x,y,z,s,c in((-1.6,5.2,1.0,.8,"#fff3d6"),(-2.5,5.4,1.55,.9,"#ffe2b0"),(-1.9,6.2,1.95,.75,"#fdf0dc"),(-2.9,6.2,2.3,.8,"#fff3d6"),(-1.2,6.4,1.1,.6,"#ffd9b0"),(2.7,7.4,1.0,.8,"#fff3d6"),(3.4,7.6,1.4,.8,"#ffe2b0"),(2.4,8.2,1.3,.7,"#fdf0dc")):
        with made() as h: box((0,0,.4),(.95,.8,.8),mat(c),bevel=.02); slab([(-.6,.78),(.6,.78),(.0,1.35)],.95,rr,bevel=.02); [box((d*.24,-.41,.45),(.15,.02,.24),mat("#5a8fae",coat=.5),bevel=0) for d in(-1,1)]; box((.28,.1,1.2),(.12,.12,.35),rr)
        h.place((x,y,z-.35),(0,0,R.uniform(-18,18)),s)
    [tree(x,y,z,.42,"#5f9f4c") for x,y,z in((-2.1,5.0,.7),(-1.0,5.6,.5),(-3.2,5.4,1.6),(2.2,7.2,.6))]; [ (lathe([(.1,0),(.03,.9)],mat("#f3efe4"),(x,y,z)),ball((x,y,z+.95),.1,mat("#d8512f"))) for x,y,z in()]
    boat((-1.55,1.3,0),.62,-14,"#ffffff","#ffffff"); boat((2.1,2.8,0),.5,20,"#ffffff","#ff8a5c")
    umbrella(-1.55,-1.9,1.85,.62,"#ff7f6a",(-10,14,0),12,"#fff",c2="#fff"); box((-1.35,-2.05,.2),(.95,.5,.05),mat("#ffd23d"),(0,0,14),bevel=.02); lathe([(.17,0),(.22,.5),(.21,.52),(.16,.45)],mat("#f5b52a",rough=.1,trans=.3,coat=1),(1.5,-2.0,.12)); [ball((1.5+R.uniform(-.13,.13),-2.0+R.uniform(-.13,.13),.66),.09,fo,seg=10) for _ in range(9)]; torus((1.74,-2.0,.38),.12,.03,mat("#fff",coat=1,rough=.1),(90,0,0)); from nature import starsh; o=starsh(.24,.5,.08,mat("#ff9a5a",rough=.8)); o.location=(.55,-2.2,.17); o.rotation_euler=rad(-84,0,20)
    birds(((-.6,5.3,1.1),(.0,5.6,1.0),(1.3,5.2,1.1)),"#ffffff"); [kit.cloud(x,14,z,s,None,i) for i,(x,z,s) in enumerate(((-2.7,7.8,1.2),(2.9,7.4,1.3)))]
def xiamen():
    sky([(0,"#ffe1d6"),(.5,"#fff4ee"),(1,"#8fcbee")],"#fff8f4",.9); day(1100); view(dof=.4,pitch=11,cz=2.75); kit.water(color="#5fbccb",waves=.12,z=0,scale=1.4); gm=mat("#7fb86a",vary=.25,rough=1); o=ball((0,8,-1.2),1,gm,seg=48); o.scale=(4.2,3.0,3.0); rk=mat("#d9c2a2",color2="#b59a7c",rough=.9,bump=.5,bscale=5); q=ball((-1.1,8.4,2.6),1,rk,seg=48); [setattr(p,"co",p.co*(1+.3*noise.noise(p.co*1.6))) for p in q.data.vertices]; q.scale=(1.0,.9,1.35); tube([(-.6,8,3.9),(-.6,8,4.5)],.02,mat("#fff"),smooth=False)
    red=mat("#d8664a",rough=.6); wh=mat("#fff6ea",rough=.7)
    def villa(x,y,z,s,c,r):
        with made() as h:
            box((0,0,.75),(1.9,1.3,1.5),mat(c,rough=.8),bevel=.02); [box((0,0,zz),(2.0,1.4,.08),wh,bevel=.01) for zz in(.02,.75,1.5)]; slab([(-1.05,1.52),(1.05,1.52),(.6,2.05),(-.6,2.05)],1.4,red,bevel=.02)
            for k in range(2):
                for i in range(4): xx=-.68+.45*i; slab([(xx-.13,.1+.75*k),(xx+.13,.1+.75*k),(xx+.13,.42+.75*k)]+[(xx+.13*math.cos(a),.42+.75*k+.13*math.sin(a)) for a in [math.pi*j/8 for j in range(1,8)]]+[(xx-.13,.42+.75*k)],.04,mat("#5a8f9a",coat=.5),(0,-.655,0),bevel=.004); [cyl((xx-.22,-.72,.38+.75*k),.035,.68,wh,seg=10,bevel=0) for _ in(0,)]
        h.place((x,y,z),(0,0,r),s)
    villa(1.35,5.8,.75,1.15,"#f7c9a8",-12); villa(-1.9,5.9,.6,1.0,"#ffd98f",12); villa(.0,7.2,1.6,.8,"#f2b0a0",0); [tree(x,y,z,s,c) for x,y,z,s,c in((-.6,5.3,.3,.6,"#6fae5c"),(2.7,5.4,.3,.7,"#7fbf5c"),(-2.9,5.0,.2,.6,"#6fae5c"),(.5,5.0,.2,.45,"#8fc86a"))]; palm(-2.7,1.2,3.6,.35,.95); palm(2.75,.8,3.2,-.35,.9)
    sd=mat("#f6e2bc",rough=.95); o=ball((0,-2.6,-.35),1,sd,seg=48); o.scale=(6,2.9,.6); bk=glaze("#20232e",rough=.08); 
    with made() as g: # the grand piano of the "piano island"
        S=[(-1.0,-.75),(1.0,-.75),(1.0,.1),(.55,.55),(.35,1.2),(-.2,1.6),(-.8,1.5),(-1.0,1.1)]; b=slab(S,.34,bk,bevel=.03); b.rotation_euler=rad(-90,0,0); b.location=(0,0,.95); l=slab(S,.05,bk,bevel=.015); l.rotation_euler=rad(-90,38,0); l.location=(-.2,0,1.75); box((0,-.95,.92),(1.96,.45,.12),bk); box((0,-.98,1.0),(1.8,.36,.05),mat("#fffdf6",rough=.2,coat=.5),bevel=.005); [box((-.84+.112*i,-.98,1.028),(.006,.36,.01),mat("#555"),bevel=0) for i in range(16)]; [box((-.78+.112*i,-.9,1.05),(.06,.22,.05),bk,bevel=.005) for i in range(15) if i%7 not in(2,6)]; [cyl((x,y,.4),.07,.8,bk,bevel=0) for x,y in((-.8,-.6),(.8,-.6),(-.3,1.1))]; box((0,-.62,1.32),(1.0,.04,.4),bk,(-12,0,0)); tube([(.75,-.2,1.1),(.5,-.2,1.75)],.02,gold(),smooth=False); [tube([(-.6+.15*i,-.6,1.14),(-.5+.08*i,1.0-.12*i,1.14)],.008,gold(),smooth=False,res=1) for i in range(9)]
    g.place((0,-1.0,.12),(0,0,-20),1.05); nt=mat("#ff7f8a",rough=.4,coat=.4)
    for x,z,s,k in((-.6,3.4,.7,1),(.5,4.1,.6,0),(1.2,3.2,.6,1),(-.1,5.0,.55,1)): ball((x,-.8,z),(.2*s,.1,.15*s),nt,(0,-20,0)); tube([(x+.17*s,-.8,z),(x+.17*s,-.8,z+.8*s)],.03*s,nt,smooth=False); (tube([(x+.17*s,-.8,z+.8*s),(x+.45*s,-.8,z+.55*s),(x+.38*s,-.8,z+.3*s)],[.05*s,.04*s,.01],nt) if k else None)
    [flower((x,y,.25),.24,mat(c,sss=.4),mat("#ffd24a"),5,(50,0,0),20) for x,y,c in((-1.9,-1.9,"#ff6f9a"),(-1.6,-2.1,"#ff9dc0"),(1.8,-1.9,"#ff6f9a"),(2.1,-2.1,"#ff9dc0"))]; birds(((-1.4,5.7,1),(2.0,5.6,1)),"#fff")
def sanya():
    sky([(0,"#bdeef0"),(.5,"#e9fbf8"),(1,"#56b5ea")],"#f4fdff",.9); day(1200,warm="#fff4da"); view(dof=.35,pitch=14,cz=2.6); kit.water(color="#2fbcc4",waves=.14,z=0); sd=mat("#fbeac4",rough=.95,bump=.2,bscale=30); o=ball((0,-2.9,-.35),1,sd,seg=48); o.scale=(7,3.4,.62); fo=mat("#fff",rough=.6,sss=.5); [ball((x,.35+.3*math.sin(x*.8)+.08*math.sin(x*4),.03),(.12,.09,.05),fo,seg=8) for x in [-3.4+.09*i for i in range(76)]]
    [ (lambda q:([setattr(p,"co",p.co*(1+.3*noise.noise(p.co*1.6+Vector((k,0,0))))) for p in q.data.vertices],setattr(q,"scale",s)))(ball((x,y,z),1,mat("#d2b48e",color2="#a88a68",rough=.9,bump=.5,bscale=5),seg=40)) for k,(x,y,z,s) in enumerate(((-2.0,6.0,.5,(.9,.8,1.5)),(-1.0,6.6,.3,(.7,.7,.9)),(2.4,7.4,.3,(.8,.7,1.0))))]; [setattr(ball((x,16,-.5),1,mat(c,rough=1),seg=30),"scale",s) for x,c,s in((3.6,"#7fc0b0",(3.4,2,2.6)),(-4.0,"#9fd0cc",(3,2,1.9)))]
    palm(-2.35,-.2,4.6,.85,1.25); palm(2.5,.3,4.0,-.75,1.15); palm(-2.9,1.4,3.6,.3,1.0); hm=mat("#ff8a5c",rough=.8,sss=.3); w=mat("#fff6e6",rough=.8)
    A,B=(-1.65,-.35,1.75),(1.9,.2,1.75); 
    v=[];f=[]
    for i in range(25):
        t=i/24
        for j in range(7): u=j/6-.5; v.append((A[0]+.45+(B[0]-A[0]-.9)*t,-.1+u*1.1*(math.sin(math.pi*t)**.5*.9+.1)+(-.35+.55*t),1.68-.95*math.sin(math.pi*t)+.75*u*u*math.sin(math.pi*t)))
    for i in range(24):
        for j in range(6): a=i*7+j; f.append((a,a+1,a+8,a+7))
    me=bpy.data.meshes.new("h"); me.from_pydata(v,[],f); me.update(); o=_obj(me,hm); me.materials.append(w); [setattr(p,"material_index",(i//6//2)%2) for i,p in enumerate(me.polygons)]; md=o.modifiers.new("s","SOLIDIFY"); md.thickness=.04; [tube([A if t==0 else B,v[(0 if t==0 else 24)*7+j]],.012,w,smooth=False,res=1) for t in(0,1) for j in(0,3,6)]
    with made() as c: critter("#f2a552","#fff6ea","point","#fbd3c0",(.4,.3,.3),"#fff6ea",nose="#d8655a",n=.4,smooth_=True); [ball((d*.52,-1.14,3.52),(.36,.09,.27),glaze("#1d2130",rough=.05)) for d in(-1,1)]; tube([(-.9,-1.12,3.6),(0,-1.22,3.62),(.9,-1.12,3.6)],.05,glaze("#1d2130"))
    c.place((.12,-.15,.78),(-14,0,0),.36)
    with made() as k: lathe([(.01,0),(.42,.05),(.55,.35),(.5,.62),(.44,.66),(.01,.55)],mat("#8a5a30",rough=.8,vary=.3,vscale=7)); lathe([(.44,.62),(.4,.67),(.3,.6),(.01,.58)],mat("#fffdf4",sss=.4)); tube([(.1,0,.55),(.25,-.05,1.25),(.45,-.05,1.32)],.035,mat("#ff6f8a")); flower((-.3,-.25,.7),.2,mat("#ff8fb0",sss=.4),mat("#ffd24a"),5,(50,0,0),15)
    k.place((-1.35,-2.0,.2),(0,0,0),.95); o=slab([(0,1.15),(.24,.85),(.3,.2),(.24,-.6),(0,-1.0),(-.24,-.6),(-.3,.2),(-.24,.85)],.07,mat("#ffd23d",rough=.25,coat=.8),(1.7,-1.35,1.2),(6,14,-12),1.15,.02,True); slab([(0,.9),(.09,.6),(.09,-.6),(0,-.8),(-.09,-.6),(-.09,.6)],.02,mat("#2fa5c9",coat=.8),(1.7,-1.41,1.2),(6,14,-12),1.15,.005,True); from nature import starsh; o=starsh(.26,.5,.09,mat("#ff7f5a",rough=.8)); o.location=(.35,-2.2,.24); o.rotation_euler=rad(-84,0,20); [kit.cloud(x,15,z,s,None,i) for i,(x,z,s) in enumerate(((-.6,7.0,1.3),(2.6,6.0,1.1)))]; birds(((.2,5.0,1),(.7,5.3,1)),"#fff")
def nanjing():
    sky([(0,"#ffe2b8"),(.5,"#fff3dc"),(1,"#93c2e6")],"#fff7ea",.88); day(1050); view(dof=.4,pitch=9,cz=2.8); kit.water(color="#7fa8a8",waves=.1,z=0); br=mat("#a9a49c",vary=.14,vscale=5,rough=.9,bump=.2,bscale=18); red=mat("#c8402c",rough=.4,coat=.3); rf=mat("#5f7f7a",rough=.45,coat=.2); rg=mat("#456460",rough=.4); Y=4.6; ar=[(.85*math.cos(math.pi*i/20),1.05+.85*math.sin(math.pi*i/20)) for i in range(21)]
    slab([(-4.2,0),(-.85,0)]+ar[::-1]+[(.85,0),(4.2,0),(4.2,2.75),(-4.2,2.75)],1.6,br,(0,Y,0),bevel=.015); [box((0,Y-.81,.2+.22*i),(8.4,.01,.012),mat("#cfcac0"),bevel=0) for i in range(12) if .2+.22*i>2.0]; [box((-4+.42*i,Y-.62,2.95),(.26,.3,.4),br,bevel=.02) for i in range(20)]; box((0,Y,1.0),(1.7,.3,2.1),mat("#5a2a20"),bevel=0); torus((0,Y-.82,1.05),.93,.08,mat("#d9d3c6"),(90,0,0),arc=180); text("金陵",(0,Y-.84,2.32),.2,mat("#8a2a20"),depth=.01)
    with made() as g: hall(3.0,1.6,.85,mat("#f0c98a",emit=.15),rf,rg,red,door=mat("#a8362a"),rh=.35,over=.45,lift=.42,cols=6)
    g.place((0,Y,2.75))
    with made() as g: hall(2.2,1.2,.6,mat("#f0c98a",emit=.15),rf,rg,red,door=mat("#a8362a"),rh=.8,over=.45,lift=.42,cols=5)
    g.place((0,Y,3.85)); [kit.lantern((d*.95,Y-1.0,3.35),.16,"#ef3b22",1.2) for d in(-1,1)]
    def plane(x,y,s): tube([(x,y,0),(x+.1,y,1.6*s),(x-.05,y,2.9*s)],[.24*s,.15*s],mat("#d9d0bc",color2="#a8a48c",vscale=3)); [ball((x+R.gauss(0,.75)*s,y+R.gauss(0,.5)*s,(3.4+R.gauss(0,.5))*s),R.uniform(.25,.5)*s,mat(c,rough=.95,sss=.3,vary=.2),seg=12) for c in(["#e8b23a","#f0c95a","#d99a2e"]*15)]
    plane(-3.0,2.2,.98); plane(3.05,2.4,1.02); box((0,.95,.1),(9,2.2,.45),mat("#cfc4ac",vary=.1,rough=.85),bevel=.03); pk=mat("#f3a89a",rough=.6)
    def painted(p,s,r,c): # painted boat of the Qinhuai
        with made() as b:
            fuse([ball((0,0,.12),(1.5,.42,.24)),ball((1.4,0,.38),(.35,.16,.14)),ball((-1.4,0,.38),(.35,.16,.14))],mat("#8a3a24",coat=.4),.045,4); [cyl((x,y,.75),.035,.85,red,seg=10,bevel=0) for x in(-.75,-.25,.25,.75) for y in(-.26,.26)]
            with made() as q: roof(1.8,.7,.32,mat("#e8a52a",coat=.4,rough=.35),gold(),0,.16,.2,rows=16)
            q.place((0,0,1.15)); [kit.lantern((x,-.36,.95),.1,"#ff5a2a",2.5) for x in(-.75,-.25,.25,.75)]; box((0,-.24,.42),(1.6,.04,.14),mat(c),bevel=.01)
        b.place(p,(0,0,r),s)
    painted((-.55,-1.0,0),1.05,8,"#ffd23d"); painted((1.6,-.35,0),.6,-160,"#4fb0a0"); [ (cyl((x,y,.03),.13,.03,pk,seg=12),flower((x,y,.06),.17,mat("#ff9dc0",sss=.4),mat("#ffcf5a",emit=4),7,(0,0,0),40,.3)) for x,y in((-2.0,-1.9),(-1.0,-2.2),(.9,-1.9),(1.9,-1.7),(2.3,-1.0))]; lf=petal(1,.5,mat("#e8b23a",sss=.3),.3,.6); sprinkle(lf,30,(-2.7,2.7),(-3,3),(.1,6),(.09,.17)); lf.hide_render=True
def guangzhou():
    sky([(0,"#ffd9cc"),(.5,"#fdeee9"),(1,"#8fb8ec")],"#fff3f0",.88); day(1050); view(dof=.35,pitch=7,cz=2.95,height=7.2); kit.water(color="#8fb0d8",waves=.1,z=0); W=mat("#f6f2f6",rough=.3,metal=.3,coat=.5); Y=5; X=.1; H=6.0; N=24; rb=lambda t:.95-1.15*t+.92*t*t if t<1 else .72; r=lambda t:.34+.95*(t-.62)**2*1.6
    cs=["#ff6f8a","#ffb04a","#ffe06a","#6fd09a","#5fb0f0","#a98af0"]
    for i in range(N):
        a=6.283*i/N; P=[(X+math.cos(a+1.9*t)*r(t),Y+math.sin(a+1.9*t)*r(t),H*t) for t in [k/12 for k in range(13)]]; tube(P,.022,W,res=2)
    for k in range(22): t=k/21; tr=torus((X,Y,H*t),r(t),.02,mat(cs[(k*6)//22],emit=.5,rough=.4) if k%2 else W,seg=40)
    cyl((X,Y,H*.5),.16,H,mat("#d9d3e6"),bevel=0); [cyl((X,Y,H*t),r(t)*.9,.28,gl("#c9d6f2",emit=.1),seg=30) for t in(.12,.3,.55,.78,.93)]; lathe([(.12,0),(.07,.6),(.03,.65),(.015,1.5)],W,(X,Y,H)); ball((X,Y,H+.05),(.5,.5,.08),W)
    [tower(x,y,w,h,c,lit=.35,cap=k) for x,y,w,h,c,k in((-2.6,7,.75,3.6,"#a9bfe8","spire"),(-1.7,8,.7,2.6,"#e0c6dc",None),(1.6,8,.75,3.2,"#c3b6e4",None),(2.6,7,.8,4.4,"#9fb8e6","spire"),(-3.4,9,.8,2.6,"#f0cfc6",None),(3.3,9,.7,3.0,"#e0c6dc","dome"),(1.0,10,.7,2.2,"#c9d6ee",None))]; [kit.cloud(x,15,z,s,mat("#fff6f4",rough=1,sss=.5),i) for i,(x,z,s) in enumerate(((-2.7,6.6,1.3),(2.9,7.2,1.2)))]
    # kapok, flower of the city
    br=[]; branch((-3.1,-.2,.6),(1,0,1.1),3.0,.13,mat("#8a6a58"),3,br,.3); kp=mat("#f0452a",rough=.45,sss=.35); R.shuffle(br); [flower((p.x,p.y-.1,p.z),R.uniform(.22,.32),kp,mat("#ffc83a"),5,(R.uniform(40,85),0,R.uniform(-40,40)),24,.4,1,.7) for p in br[:17]]
    box((0,-2.0,-.05),(9,2.1,.4),mat("#e2cfae",vary=.08,rough=.8),bevel=.03); bw=mat("#dcae66",vary=.25,vscale=6)
    for x,k in((-.95,0),(1.15,1)): # dim sum
        torus((x,-1.75,.24),.72,.07,mat("#b98545")); cyl((x,-1.75,.33),.72,.3,bw); torus((x,-1.75,.5),.72,.06,mat("#b98545")); cyl((x,-1.75,.485),.66,.03,mat("#f1d9a5"),bevel=0)
        for a in(0,2.1,4.2):
            px,py=x+math.cos(a+.5)*.33,-1.75+math.sin(a+.5)*.33
            if k: fuse([ball((px,py,.66),(.25,.17,.16)),ball((px,py-.05,.62),(.2,.16,.14))],mat("#ffe0d2",rough=.25,sss=.6,coat=.5),.02,3); [tube([(px-.16+.08*i,py-.12,.6),(px-.15+.075*i,py-.02,.83)],.015,mat("#ffb9a5"),res=1) for i in range(5)]
            else: cyl((px,py,.62),.2,.26,mat("#ffd45a",rough=.5),bevel=.04); ball((px,py,.75),(.19,.19,.09),mat("#e8a58a",rough=.4,bump=.3,bscale=20)); ball((px,py,.83),.05,mat("#ff7a1f",coat=.8))
    steam(-.95,-1.5,.9,2,.7); steam(1.15,-1.5,.9,2,.7); boat((1.9,1.6,0),.6,-14,"#fff")
def shenzhen():
    sky([(0,"#d2e2ff"),(.45,"#e9ecff"),(1,"#7f9df0")],"#f0f3ff",.88); day(1000,warm="#fff2ff"); view(dof=.3,pitch=6,cz=2.95,height=7.2); ground(mat("#c9d3f2",rough=.35,coat=.4),0); gr=mat("#8fd08a",sss=.3,vary=.2); o=ball((0,3.0,-.55),1,gr,seg=40); o.scale=(4.5,2.5,.9); W=mat("#eaf2ff",emit=.9)
    X,Y=0,5.5; P=[(.62,0),(.62,3.3),(.5,4.6),(.3,5.5),(.12,6.0),(.03,6.9)]
    for q,(c,s) in enumerate((("#7fb0f5",1.0),)): lathe(P,gl(c),(X,Y,0),seg=8,smooth=False); [tube([(X+math.cos(a)*r*1.01,Y+math.sin(a)*r*1.01,z) for r,z in P[:5]],.025,W,smooth=False,res=2) for a in [i*.7854 for i in range(8)]]; [torus((X,Y,z),.63,.012,W,seg=8) for z in [.4*i for i in range(1,9)]]
    for x,y,w,h,c,k in((-1.45,6.5,.8,4.3,"#a99af0","spire"),(1.5,6.6,.85,4.7,"#7fd0e8",None),(-2.6,6,.85,3.2,"#8fc3f5",None),(2.7,6.2,.8,3.6,"#c3a5f0","dome"),(-3.4,8,.9,4.4,"#a5b8f0",None),(3.6,8,.8,4.8,"#9fc8f0","spire"),(-.9,8.5,.8,3.4,"#c9d6f7",None),(.9,8.6,.8,3.2,"#d6c6f2",None)): tower(x,y,w,h,c,"#ffffff",.8,lit=.45,cap=k)
    def drone(x,y,z,s,r): 
        with made() as d: ball((0,0,0),(.32,.32,.13),glaze("#ffffff",rough=.1)); ball((0,-.3,-.02),.08,mat("#2fd0ff",emit=4)); [ (tube([(0,0,.02),(math.cos(a)*.62,math.sin(a)*.62,.06)],.035,mat("#38405c",coat=.5),smooth=False),cyl((math.cos(a)*.62,math.sin(a)*.62,.14),.34,.012,mat("#c9e6ff",alpha=.5,rough=.1),bevel=0),cyl((math.cos(a)*.62,math.sin(a)*.62,.1),.05,.1,mat("#38405c")),ball((math.cos(a)*.62,math.sin(a)*.62,0),.045,mat("#ff5a8a",emit=4))) for a in(.785,2.356,3.927,5.498)]
        d.place((x,y,z),(14,r,r*2),s)
    drone(-1.55,-.6,4.9,.85,8); drone(1.75,.2,5.6,.62,-10); drone(1.3,-.8,2.9,.55,12)
    with made() as rb: # small robot
        w=glaze("#fbfcff",rough=.1); bl=glaze("#3f7ff0",rough=.15); fuse([ball((0,0,.75),(.55,.45,.6))],w,.03,3); ball((0,0,1.75),(.72,.6,.55),w); ball((0,-.36,1.76),(.55,.3,.36),glaze("#141a30",rough=.05)); [ball((d*.2,-.64,1.8),(.09,.04,.13),mat("#5fe6ff",emit=5)) for d in(-1,1)]; tube([(-.1,-.66,1.6),(0,-.67,1.56),(.1,-.66,1.6)],.015,mat("#5fe6ff",emit=5)); [ (fuse([tube([(d*.5,0,1.05),(d*.85,-.1,1.0+.35*(d>0)),(d*.95,-.2,.75+1.0*(d>0))],[.13,.12])],w,.025,3),ball((d*.96,-.22,.7+1.12*(d>0)),.15,bl),ball((d*.7,0,1.78),(.1,.2,.2),bl),ball((d*.25,-.08,.14),(.24,.32,.15),bl)) for d in(-1,1)]; tube([(0,0,2.25),(0,0,2.55)],.025,bl,smooth=False); ball((0,0,2.6),.08,mat("#ff5a8a",emit=3)); ball((0,-.43,.85),.13,mat("#ffd23d",emit=1))
    rb.place((-.35,-1.0,0),(0,0,10),1.0); [tree(x,y,0,.62,c) for x,y,c in((-2.3,.8,"#7fc87a"),(2.3,1.0,"#8fd08a"),(-1.5,2.0,"#a5d98a"),(1.4,2.2,"#7fc87a"))]; [flower((R.choice([-1,1])*R.uniform(1.3,2.5),R.uniform(-1.8,-.3),.16),.2,mat(c,sss=.4),mat("#ffd24a"),5,(40,0,0),20) for c in["#ff6f9a","#ffb3cc","#fff"]*4]; [torus((0,Y-1.5,z),r,.012,mat("#bfe6ff",emit=2),(76,0,0)) for z,r in()]
def hangzhou():
    sky([(0,"#e6f3d6"),(.5,"#f8fcee"),(1,"#9fd2e2")],"#fbfef4",.9); day(1100); view(dof=.35,pitch=17,cz=3.3,height=8.0); G=[mat(c,vary=.25,sss=.2,rough=.9) for c in("#6fb04a","#84c25a","#5fa044")]; ground(mat("#a5b86a",vary=.2),-.1,.1,.4,fn=lambda x,y:.32*max(0,y+.8)+.35*math.sin(x*.5+.6))
    b=ball((0,0,0),1,G[0],seg=10); bs=[ball((0,0,0),1,m,seg=10) for m in G]
    for k in range(15):
        y0=-1.0+k*.62
        for i in range(62): x=-4+.13*i; y=y0+.55*math.sin(x*.6+k*.15); z=-.1+.32*max(0,y+.8)+.35*math.sin(x*.5+.6); copy(bs[k%3],(x,y,z+.12),(0,0,R.uniform(0,90)),(.14+R.uniform(-.02,.03),.17,.17+R.uniform(-.02,.03)))
    [setattr(q,"hide_render",True) for q in bs+[b]]; [peak(x,y,h,w,mat(c,rough=1),x+5,1.05,.25,z=2.4) for x,y,h,w,c in((-4,17,4.4,6,"#a9d0b0"),(4.5,19,5.2,7,"#98c4b4"),(0,28,6.2,11,"#bcdcd6"))]; mist(12,3.9,2.8,"#f8fcf0",.85,60)
    with made() as pg:
        red=mat("#b5482e",rough=.5); rf=mat("#5f7a6a",rough=.5); rg=mat("#4a6256"); z=2.9
        for t in range(5):
            r=.95-.13*t; cyl((1.45,8.6,z+.3),r*.72,.6,mat("#e8c08a",emit=.12),seg=8); [cyl((1.45+math.cos(a)*r*.86,8.6+math.sin(a)*r*.86,z+.3),.04,.6,red,seg=8,bevel=0) for a in [i*.7854+.39 for i in range(8)]]; lathe([(r*1.4,-.03),(r*1.05,.1),(r*.62,.3)],rf,(1.45,8.6,z+.6),smooth=False,seg=8); z+=.82
        lathe([(.4,0),(.1,.3),(.14,.42),(.02,.95)],gold(),(1.45,8.6,z-.1))
    group(pg.objs,(1.45*.38,8.6*.38,2.75*.38),(0,0,0),.62)
    def picker(p,s,c,r): person(p,s,c,"#fff",style="lady",female=True,arms=((-.75,1.25,-.75),(.85,1.4,-.7)),rot=(0,0,r),extra=lambda:lathe([(1.0,0),(.55,.26),(.02,.6)],mat("#e0bd72",vary=.2,vscale=9),(0,.02,3.1),smooth=False)); 
    picker((-.95,.1,.55),.72,"#4f9fb8",8); lathe([(.3,0),(.42,.42),(.38,.43),(.01,.3)],mat("#c99a5e",vary=.3,vscale=9),(-.2,-.55,.75)); [ball((-.2+R.uniform(-.26,.26),-.55+R.uniform(-.26,.26),1.18),(.11,.06,.05),G[1],(0,0,R.uniform(0,180)),seg=8) for _ in range(26)]; picker((1.6,2.6,1.75),.42,"#ff8fa6",-14)
    # a glass of Longjing
    with made() as c: lathe([(.01,0),(.36,.0),(.42,.1),(.46,1.05),(.43,1.05),(.39,.12),(.01,.08)],mat("#f4fffa",rough=.02,coat=1,alpha=.3)); cyl((0,0,.5),.38,.78,mat("#d9ec84",rough=.05,coat=1,sss=.4,emit=.12,alpha=.8),bevel=0); [ (lambda p:(setattr(p,"location",(R.uniform(-.2,.2),R.uniform(-.2,.1)-.12,R.uniform(.2,.6))),setattr(p,"rotation_euler",rad(R.uniform(60,110),0,R.uniform(0,360)))))(petal(.3,.2,G[0],.2,.5)) for _ in range(9)]
    c.place((1.45,-1.5,.2),(0,0,0),1.15); steam(1.45,-1.3,1.55,2,.7); birds(((-1.5,5.6,1),(-1.0,5.9,1)),"#5a7a6a")
def suzhou():
    sky([(0,"#e2ebee"),(.5,"#f6fafa"),(1,"#a5cbe2")],"#fafdfd",.9); day(1050); view(dof=.4,pitch=9,cz=2.75); kit.water(color="#7fb0a8",waves=.08,z=0); wh=mat("#fbf9f2",rough=.9,vary=.03); tl=mat("#4d545e",rough=.6); wd=mat("#7a3f2c",rough=.5); st=mat("#d6d2c6",rough=.85,vary=.1)
    def house(x,y,w,d,h,s):
        X=x; box((X,y,h/2+.35),(w,d,h),wh,bevel=.01); box((X,y,.2),(w+.1,d+.1,.4),st,bevel=.02)
        # stepped "horse head" gable towards us
        for k,(ww,zz) in enumerate(((w*1.02,h+.35),(w*.68,h+.72),(w*.34,h+1.08))): box((X,y-d/2+.06,zz+.02),(ww,.14,.42),wh,bevel=.01); box((X,y-d/2+.06,zz+.26),(ww+.14,.26,.07),tl,bevel=.02); [tube([(X+q*(ww/2+.02),y-d/2+.06,zz+.28),(X+q*(ww/2+.16),y-d/2+.06,zz+.4)],[.04,.02],tl,smooth=False) for q in(-1,1)]
        [slab([(0,0),(w*.55,-.62),(w*.55,-.52),(0,.12)],d,tl,(X,y,h+1.1),(0,0,0),(q,1,1),bevel=.01) for q in(-1,1)]
        for k in range(2): f=y-d/2-.02; box((X+s*w*.18,f,1.1+1.15*k),(.55,.05,.7),wd,bevel=.01); box((X+s*w*.18,f-.02,1.1+1.15*k),(.45,.03,.6),mat("#f0d9a8",emit=.35),bevel=0); [box((X+s*w*.18+(j-1)*.14,f-.04,1.1+1.15*k),(.02,.02,.6),wd,bevel=0) for j in range(3)]; box((X+s*w*.18,f-.04,1.1+1.15*k),(.45,.02,.02),wd,bevel=0)
        kit.lantern((X+s*(w*.5-.12)*1.0,y-d/2-.25,2.15),.17,"#ef3b22",.9)
    house(-2.35,2.4,1.9,2.2,2.5,1); house(2.4,2.8,1.9,2.2,2.3,-1); house(-2.2,5.6,1.7,2.4,2.9,1); house(2.25,6.2,1.7,2.4,2.8,-1); house(-1.9,9.4,1.5,2.4,2.6,1); house(2.0,9.8,1.5,2.4,3.0,-1)
    H=1.35; Wd=1.75; pts=[(-Wd+2*Wd*i/40,.35+H*math.cos((-1+2*i/40)*math.pi/2)**1.2) for i in range(41)]; r=.95; arch=[(r*math.cos(math.pi*i/26),r*math.sin(math.pi*i/26)) for i in range(27)]; slab(pts+[(Wd,-.2),(r,-.2)]+arch+[(-r,-.2),(-Wd,-.2)],.9,st,(0,7.6,0),bevel=.015); [ (box((x,7.12,z+.2),(.08,.08,.4),st,bevel=.01)) for x,z in pts[2:-2:5]]; tube([(x,7.12,z+.36) for x,z in pts[2:-2]],.04,st,res=2)
    boat((-.35,-.2,0),1.0,64,"#6b4a34",lan=True); person((-.62,-.95,.2),.42,"#4f7fa8","#fff",style="none",arms=((-.8,1.2),(.9,1.9)),extra=lambda:lathe([(1.02,0),(.55,.28),(.02,.66)],mat("#dcb568",vary=.2,vscale=9),(0,.02,3.05),smooth=False)); tube([(-.22,-1.15,1.75),(.35,-1.6,-.2)],.025,mat("#a8693a"),smooth=False); boat((.3,4.2,0),.6,80,"#6b4a34")
    willow(-2.75,.2,1.35,"#9ccb62"); [box((d*2.6,.0-.5*i,.1),(1.5,.45,.25-.08*i),st,bevel=.02) for d in(1,) for i in range(3)]; [flower((x,y,.12),.3,mat("#ff9dbb",sss=.4),mat("#ffd24a"),8,(0,0,0),40,.3,2) for x,y in((1.4,-1.4),(1.9,-1.9),(-1.9,-1.7))]; [cyl((x,y,.02),q,.03,mat("#5da66a",rough=.5),seg=20,bevel=.01) for x,y,q in((1.15,-1.7,.28),(1.65,-1.5,.3),(-1.6,-1.5,.3),(-2.2,-1.9,.28))]; kit.petals(20,"#ffc2d0")
def lhasa():
    sky([(0,"#d3e6fa"),(.5,"#eef6fd"),(1,"#3f8fe0")],"#f6fbff",.9); day(1200); view(dof=.35,pitch=8,cz=2.85); sn=mat("#ffffff",rough=.8,sss=.3); [peak(x,y,h,w,mat(c,rough=1),x+4,1.2,.42,110,(sn,.42),z=-.4) for x,y,h,w,c in((-3.6,15,6.6,5.4,"#7f93b8"),(3.4,17,8.0,6,"#7088b0"),(0,24,8.4,8,"#8fa5c8"))]; mist(11,1.2,2.6,"#eef6fc",.7); ground(mat("#c9b98a",vary=.2),0,.06); g=gold("#ffc83a",rough=.2); W=mat("#fffaf0",rough=.9); Rr=mat("#9a2a20",rough=.8); wn=mat("#3a1a14"); Y=4.8
    slab([(-2.7,0),(2.7,0),(2.55,2.2),(-2.55,2.2)],1.6,W,(0,Y,0),bevel=.02); box((0,Y,2.38),(5.2,1.7,.36),Rr,bevel=.02); [ball((-2.3+.42*i,Y-.88,2.38),(.09,.03,.09),g,seg=12) for i in range(12)]
    for i in range(6):
        if i in(2,3): continue
        for k in range(2): x=-2.1+.84*i; slab([(x-.16,.55+.8*k),(x+.16,.55+.8*k),(x+.13,1.0+.8*k),(x-.13,1.0+.8*k)],.04,wn,(0,Y-.79,0),bevel=0); box((x,Y-.84,1.06+.8*k),(.44,.1,.06),mat("#ffcf5a"),bevel=.01)
    box((0,Y-.82,.85),(1.5,.12,1.7),mat("#7a241c"),bevel=.02); [box((d*.32,Y-.9,.78),(.58,.05,1.45),mat("#b5382a",coat=.3),bevel=.01) for d in(-1,1)]; [cyl((d*.85,Y-1.1,.95),.09,1.9,Rr,seg=14) for d in(-1,1)]; box((0,Y-1.05,1.95),(2.1,.5,.16),mat("#ffcf5a"),bevel=.02); [slab([(-1.05,0),(1.05,0),(1.05,-.3),(-1.05,-.26)],.01,mat("#fffaf0",sss=.4),(0,Y-1.32,1.88),bevel=0)]
    for x,z,s in((0,2.55,1.0),(-1.75,2.55,.55),(1.75,2.55,.55)):
        with made() as q: box((0,0,.25),(1.5,1.0,.5),Rr,bevel=.02); roof(1.7,1.2,.6,g,g,.5,.36,.32,rows=14); lathe([(.07,0),(.15,.1),(.05,.26),(.1,.38),(.01,.62)],g,(0,0,1.1))
        q.place((x,Y,z),scale=s)
    torus((0,Y-.85,2.95),.26,.045,g,(90,0,0)); [tube([(0,Y-.85,2.95),(.26*math.cos(a),Y-.85,2.95+.26*math.sin(a))],.02,g,smooth=False) for a in [i*.785 for i in range(8)]]; [fuse([ball((d*.52,Y-.8,2.75),(.2,.13,.12)),ball((d*.4,Y-.85,2.95),(.09,.08,.09)),tube([(d*.43,Y-.83,2.82),(d*.4,Y-.85,2.93)],.05)],g,.02,3) for d in(-1,1)]
    cs=["#2f7fe0","#fffdf6","#e2382c","#3fae5a","#ffd02e"]
    for a,b,n,sg in(((-3.0,.6,5.9),(1.2,3.8,3.3),19,.7),((3.0,.2,5.6),(-1.0,3.8,3.2),18,.7),((-3.0,-.6,3.6),(3.0,-.8,4.6),22,1.0)):
        A,B=Vector(a),Vector(b); pt=lambda t:A.lerp(B,t)-Vector((0,0,sg*math.sin(math.pi*t))); tube([tuple(pt(i/24)) for i in range(25)],.014,mat("#8a6a4a")); [slab([(-.14,0),(.14,0),(.13,-.32),(-.15,-.3)],.01,mat(cs[i%5],sss=.4,emit=.08),tuple(pt((i+.6)/(n+.4))),(R.uniform(-18,18),R.uniform(-8,8),R.uniform(-14,14)),bevel=0) for i in range(n)]
    with made() as y_: # yak
        k="#3a2a26"; b=fuse([ball((0,.5,1.25),(.85,1.2,.8)),ball((0,-.2,1.75),(.65,.6,.55)),ball((0,-.85,1.35),(.48,.5,.46))]+[tube([(dx,dy,1.0),(dx,dy,.12)],[.24,.2]) for dx in(-.45,.45) for dy in(-.1,1.1)],None,.05,6); fur(b,k,.22,4500,12,rough=.2); ball((0,-1.28,1.2),(.33,.2,.24),mat("#d9b8a0",rough=.6)); [ball((d*.12,-1.46,1.24),.045,mat("#5a3a30")) for d in(-1,1)]; [ (ball((d*.33,-1.18,1.55),.085,glaze(EYE)),ball((d*.33-.02,-1.25,1.59),.025,mat("#fff",emit=3)),tube([(d*.38,-.75,1.85),(d*.95,-.8,2.0),(d*1.05,-.9,2.55)],[.13,.09,.012],mat("#f0e6cc",coat=.5))) for d in(-1,1)]; box((0,.45,2.1),(1.25,1.0,.12),mat("#c8322a",rough=.8),bevel=.05); [box((0,.45+d*.35,2.17),(1.26,.12,.02),mat("#ffd02e"),bevel=0) for d in(-1,1)]; ball((0,-1.0,.78),.12,g)
    y_.place((-1.05,-1.0,0),(0,0,24),.72); person((1.05,-1.0,0),.62,"#a8322a","#ffd02e",hair="#2a1712",style="twin",female=True,arms=((-.95,1.4),(1.0,2.7)),belt="#3fae5a")
def hongkong():
    sky([(0,"#ffdcb8"),(.45,"#ffeedd"),(1,"#7fb4ea")],"#fff5ea",.88); day(1100,warm="#ffe9cc"); view(dof=.35,pitch=9,cz=2.8,height=7.1); kit.water(color="#4fa5b8",waves=.18,z=0); gm=mat("#6fae72",rough=1,vary=.25); [peak(x,y,h,w,gm if i<2 else mat("#8fbf98",rough=1),x+5,1.05,.25,z=-.3) for i,(x,y,h,w) in enumerate(((-2.6,14,5.4,5),(3.4,15,4.8,5),(.4,19,6.2,7)))]
    for x,y,w,h,c,k in((-2.9,8.5,.7,3.6,"#a9c3e6",None),(-2.1,8,.62,4.4,"#e6c9b6",None),(-.55,8.6,.7,3.3,"#b9d6d0",None),(.35,8.2,.65,5.0,"#9fb8e0","spire"),(1.2,8.8,.7,3.7,"#f0cfc0",None),(2.0,8,.66,4.1,"#c6bce2",None),(2.85,8.6,.7,3.2,"#a9d0da",None),(-3.7,9,.8,2.6,"#f0dcc0",None),(3.6,9,.8,3.9,"#b0c3e8",None)): tower(x,y,w,h,c,lit=.45,cap=k)
    v=gl("#7fb0e6"); X,Y=-1.35,7.6 # faceted tower with crossed braces
    [slab([(-.4,0),(.4,0),(.4,h),(0,h+.45),(-.4,h)] if q==0 else [(-.2,0),(.2,0),(.2,h),(-.2,h+.3)],.6,v,(X+dx,Y+dy,0),bevel=.01) for q,(dx,dy,h) in enumerate(((0,0,4.6),(-.42,.25,3.5),(.42,.25,4.0)))]; [tube([(X-.4,Y-.31,.4+.95*i),(X+.4,Y-.31,1.35+.95*i)],.022,mat("#fff"),smooth=False) for i in range(4)]; [tube([(X+.4,Y-.31,.4+.95*i),(X-.4,Y-.31,1.35+.95*i)],.022,mat("#fff"),smooth=False) for i in range(4)]; [tube([(X+d*.12,Y,4.9),(X+d*.12,Y,5.9)],.02,mat("#fff"),smooth=False) for d in(-1,1)]
    with made() as j: # junk with red sails
        fuse([ball((0,0,.25),(1.6,.5,.36)),ball((1.45,0,.7),(.5,.36,.3)),ball((-1.5,0,.65),(.4,.36,.32)),box((1.3,0,.85),(.7,.6,.4))],mat("#8a4a2a",vary=.2,coat=.3),.05,4); r=mat("#d8382a",rough=.65,sss=.25)
        for mx,h,w in((-.05,3.6,1.55),(-1.05,2.6,1.05),(1.1,2.3,.9)):
            tube([(mx,0,.4),(mx,0,h+.45)],.05,mat("#6b4226"),smooth=False); P=[(mx-w*.42,.75),(mx+w*.62,.9),(mx+w*.72,h*.6),(mx+w*.42,h+.1),(mx-w*.1,h+.25),(mx-w*.38,h*.7)]; slab(P,.04,r,(0,-.07,0),bevel=.01,round_=False)
            for i in range(6): t=i/6; tube([(mx-w*.42+.03*i*w,-.13,.8+t*(h-.75)),(mx+w*(.64+.1*math.sin(t*3)-.2*t*t),-.13,.95+t*(h-.75))],.022,mat("#ffd9a0"),smooth=False,res=1)
        box((1.35,0,1.25),(.75,.6,.12),mat("#c99a5e")); kit.lantern((-1.75,0,1.3),.14,"#ff5a2a",2)
    j.place((.25,-.1,.0),(0,0,-14),1.12); w=mat("#fff",rough=.4); [setattr(torus((.25,-.1,.02),q,.02,w),"scale",(1,.42,1)) for q in(2.1,2.6)]
    with made() as f: # ferry
        fuse([ball((0,0,.2),(1.2,.38,.28))],mat("#2f8f5a",coat=.5),.04,4); box((0,0,.62),(1.7,.55,.35),mat("#fffdf4"),bevel=.05); box((0,0,.95),(1.4,.5,.28),mat("#fffdf4"),bevel=.04); [box((-.65+.26*i,-.28,.64),(.16,.02,.18),mat("#4a6a7a",coat=.5),bevel=0) for i in range(6)]; cyl((0,0,1.25),.12,.35,mat("#e8b02e"))
    f.place((-1.7,3.6,0),(0,0,6),.68); [kit.cloud(x,20,z,s,None,i) for i,(x,z,s) in enumerate(((-2.8,8.6,1.5),(3.2,9.2,1.4)))]; birds(((-1.5,5.3,1.1),(1.7,5.7,1),(-1.0,5.6,1)),"#ffffff",0); ball((2.0,-1.9,.1),(.25,.25,.1),mat("#ff8a3a"))
def panda_(loc,s,rot,arms="eat",n=.45):
    with made() as g:
        W="#fbf6ec"; K="#1a1412"; F=lambda o,c,l=.09,k=3000: fur(o,c,l,int(k*n*1.6),10)
        F(fuse([ball((0,.4,1.3),(1.3,1.05,1.3)),ball((0,.15,1.95),(1.0,.8,.8))],None),W); F(ball((0,.4,2.4),(1.1,.72,.32)),K,.08,1200)
        for d in(-1,1):
            F(fuse([tube([(d*.8,.1,.6),(d*1.1,-.7,.45),(d*1.2,-1.1,.6)],[.46,.4]),ball((d*1.22,-1.15,.65),(.4,.26,.42))],None),K,.08,1600); ball((d*1.22,-1.44,.6),(.19,.05,.16),clay("#7a605a")); F(ball((d*.95,.05,4.4),(.38,.26,.38)),K,.07,800)
            F(fuse([tube([(d*1.0,.05,2.3),(d*1.3,-.5,1.85),(d*.7,-1.05,2.0)] if arms=="eat" else [(d*1.0,.05,2.3),(d*1.6,-.2,2.6),(d*1.75,-.35,3.3)],[.4,.34])],None),K,.08,1600)
        F(fuse([ball((0,-.1,3.5),(1.4,1.08,1.15)),ball((-.65,-.4,3.12),(.68,.68,.58)),ball((.65,-.4,3.12),(.68,.68,.58)),ball((0,-.98,3.12),(.48,.38,.34))],None),W,.09,4500)
        for d in(-1,1): F(ball((d*.58,-1.04,3.52),(.31,.14,.38),rot=(0,d*28,0)),K,.05,700); ball((d*.55,-1.22,3.57),(.13,.09,.14),glaze(EYE)); ball((d*.5,-1.3,3.63),.04,mat("#fff",emit=3)); ball((d*.95,-.92,3.05),(.17,.06,.1),mat("#ffa5a0"))
        ball((0,-1.4,3.25),(.18,.11,.12),glaze(K)); tube([(-.16,-1.36,3.02),(0,-1.38,2.95),(.16,-1.36,3.02)],.025,mat(K))
    return g.place(loc,rot,s)
def chengdu():
    sky([(0,"#dcecc8"),(.5,"#f6faea"),(1,"#a5d6cc")],"#fbfdf2",.9); day(1050); view(dof=.4,pitch=13,cz=2.6,height=6.9); ground(mat("#c9b48f",rough=.85,vary=.1),0); [box((0,-3+.9*i,.004),(20,.03,.01),mat("#a8946f"),bevel=0) for i in range(12)]; [bamboo(x,y,7,r,.02,seed=i,leaves=12) for i,(x,y,r) in enumerate(((-2.7,3.4,.15),(2.75,3.2,.16),(-2.0,5,.14),(2.1,5.2,.14),(-3.2,4.8,.14)))]
    with made() as g: hall(4.4,1.8,2.0,mat("#f3dcb4"),mat("#5a6a68",rough=.5),mat("#465452"),mat("#a8482e",coat=.3),door=mat("#c9703f"),rh=.8,cols=5)
    g.place((0,6.4,0)); [kit.lantern((x,4.9,2.35),.24,"#ef3b22",.9) for x in(-1.6,0,1.6)]; box((0,5.3,2.75),(1.3,.08,.45),mat("#3a2a24"),bevel=.02); text("茶馆",(0,5.24,2.75),.26,gold(),depth=.01)
    panda_((0,.95,.28),.98,(0,0,0),"eat",.7); wd=mat("#a8693a",rough=.45,vary=.2); cyl((0,-.95,.92),1.5,.12,wd); lathe([(.55,0),(.2,.2),(.24,.88)],wd,(0,-.95,0)); bam=mat("#d9b56a",vary=.2)
    for d in(-1,1): tube([(d*1.6,1.7,.1),(d*1.6,1.7,2.3),(d*1.2,2.1,3.0),(0,2.2,3.15)],.09,bam)
    # hotpot in two halves
    cu=gold("#d99a4a",rough=.3); X,Y,Z=.1,-1.0,.98; lathe([(.4,0),(.8,.1),(.95,.42),(.9,.42),(.75,.16),(.01,.12)],cu,(X,Y,Z)); S=[(math.sin(t)*.42*(1 if 0 else 1)*0+.35*math.sin(t*math.pi*2),-.88+1.76*t) for t in [i/16 for i in range(17)]]; cyl((X,Y,Z+.34),.86,.03,glaze("#d8300f",rough=.05),bevel=0)
    v=[(X+x,Y+y,Z+.362) for x,y in S]+[(X+.86*math.cos(a),Y+.86*math.sin(a),Z+.362) for a in [math.pi/2+math.pi*i/20 for i in range(1,20)]]; me=bpy.data.meshes.new("s"); me.from_pydata(v,[],[tuple(range(len(v)))]); me.update(); _obj(me,glaze("#fff0d2",rough=.05),smooth=False); tube([(X+x,Y+y,Z+.38) for x,y in S],.03,cu,smooth=False)
    [tube([(X+x-.09,Y+y,Z+.38),(X+x,Y+y+.03,Z+.4),(X+x+.1,Y+y,Z+.38)],[.04,.025],glaze("#a8140c"),res=2) for x,y in((.45,.2),(.6,-.2),(.35,-.45),(.3,.55),(.65,.1))]; [ball((X-.4+dx,Y+dy,Z+.38),.09,mat("#fff6e6",sss=.4),seg=12) for dx,dy in((0,.1),(-.2,-.2),(.05,-.4))]; steam(X,Y+.2,Z+.7,3,.75)
    for x,y in((-1.15,-1.35),(1.2,-1.4)): lathe([(.12,0),(.3,.2),(.33,.3),(.3,.3),(.01,.15)],glaze("#fdfaf2"),(x,y,.98)); dish(x,y,.36,"#fdfaf2","#2f63bd"); cyl((x,y,1.24),.27,.02,glaze("#b9c95a",rough=.05),bevel=0)
    [dish(x,y,.42) for x,y in()]; tube([(-.55,-.2,2.35),(-.15,-.75,1.55)],.03,mat("#7c2a1e"),smooth=False); tube([(-.45,-.2,2.38),(-.08,-.78,1.55)],.03,mat("#7c2a1e"),smooth=False); [flower((x,y,.2),.26,mat("#ff8fa6",sss=.4),mat("#ffd24a"),7,(35,0,0),25,.32,2) for x,y in((-2.2,-1.5),(2.2,-1.4),(-2.4,-1.0),(2.4,-.9))]
def chongqing():
    sky([(0,"#4a1f3a"),(.45,"#3a2458"),(1,"#0f1233")],"#a08ac0",.36); night(900,"#dcd6ff",1300,"#ff9a4a"); view(dof=.4,pitch=8,cz=2.9,height=7.2); stars(50); kit.water(color="#2a2350",waves=.1,z=0); rk=mat("#5a4038",color2="#3f2c2a",rough=.95,bump=.6,bscale=4); [ (lambda o:([setattr(p,"co",p.co*(1+.3*noise.noise(p.co*1.6+Vector((k*3,0,0))))) for p in o.data.vertices],setattr(o,"scale",s)))(ball((x,y,z),1,rk,seg=50)) for k,(x,y,z,s) in enumerate(((0,7.2,1.5,(4.2,2.2,4.4)),(-3,5.6,.4,(1.6,1.4,2.2)),(3.1,5.8,.5,(1.7,1.4,2.4))))]
    wd=mat("#8a3a20",rough=.5,coat=.2); rf=mat("#3a4a5c",rough=.5); rg=mat("#e8a03a",emit=1.4); wl=mat("#ffb04a",emit=1.5)
    def floor(x,y,z,w,h,rh,cols):
        with made() as g: hall(w,1.4,h,mat("#c9702a",emit=.35),rf,rg,wd,door=wl,rh=rh,over=.34,lift=.36,cols=cols)
        g.place((x,y,z)); [kit.lantern((x+dx*w*.5,y-.95,z+h*.62),.11,"#ff4a26",5,tassel=False) for dx in(-1,-.33,.33,1)]
    z=1.0
    for i,(w,h) in enumerate(((3.9,.68),(3.6,.66),(3.2,.64),(2.7,.62),(2.1,.6))): floor(.0+.1*(-1)**i,4.4+.12*i,z,w,h,.3 if i<4 else .7,6-i//2); z+=h+.22
    floor(-2.35,4.0,.75,1.5,.6,.45,3); floor(2.4,4.1,.9,1.5,.62,.5,3); floor(2.45,4.6,2.0,1.2,.6,.55,3); floor(-2.45,4.5,1.95,1.2,.55,.55,3); [cyl((x,3.75,.5),.06,1.1,wd,seg=10,bevel=0) for x in [-2.9+.45*i for i in range(14)]]; box((0,3.7,.95),(6.4,.5,.1),wd,bevel=.02); [glow((x,2.9,z_),22,"#ff9a3a",.3) for x,z_ in((-1.6,1.6),(1.6,1.8),(0,3.4))]
    # the train that runs through the city
    st=mat("#8f8aa8",rough=.6); tube([(-3.6,1.6,3.0),(-1.2,1.0,3.1),(1.4,1.1,3.35),(3.6,2.0,3.9)],.0001,st); P=spline([(-4.4,2.3,1.55),(-2.0,1.1,1.6),(.4,.7,1.75),(2.4,1.0,2.0),(4.2,2.0,2.3)],8); tube(P,[.12],st,smooth=False,res=3); [cyl((x,y,z_/2),.13,z_,st,seg=16,bevel=0) for x,y,z_ in((-1.95,1.12,1.55),(2.35,1.05,1.95))]
    L=len(P)
    for k in range(3):
        a,b=Vector(P[9+k*6]),Vector(P[14+k*6]); c=(a+b)/2; d=b-a; ang=math.degrees(math.atan2(d.y,d.x)); pit=-math.degrees(math.atan2(d.z,math.hypot(d.x,d.y))); o=box((c.x,c.y,c.z+.42),(d.length*1.08,.5,.56),glaze("#f6f8ff",rough=.12),(0,pit,ang),bevel=.12,seg=5); n=Vector((d.y,-d.x,0)).normalized(); q=c+n*.255+Vector((0,0,.5)); box(tuple(q),(d.length*.9,.02,.2),mat("#ffe6a5",emit=2.2),(0,pit,ang),bevel=0); q=c+n*.255+Vector((0,0,.25)); box(tuple(q),(d.length*1.02,.02,.08),mat("#ff5a3a",emit=.5),(0,pit,ang),bevel=0)
    boat((-1.0,-.9,0),.8,10,"#7a4030",lan=True); [box((R.uniform(-2.4,2.4),R.uniform(-1.8,1.8),.004),(R.uniform(.3,.9),.05,.004),mat("#ffb05a",emit=1.2),bevel=0) for _ in range(26)]; box((0,-2.4,-.1),(9,1.4,.35),mat("#4a3a4a",rough=.8),bevel=.03); bowl(1.35,-1.9,.5,"#d8321c","#ffd36a",h=.42); cyl((1.35,-1.9,.33),.44,.03,glaze("#c2260f",rough=.05),bevel=0); [tube([(1.35+math.cos(a+t)*r,-1.9+math.sin(a+t)*r,.38) for t in(0,.6,1.2,1.8)],.03,mat("#ffe08a",sss=.4,emit=.1),res=2) for a,r in((0,.2),(2,.28),(4,.24),(1,.12))]; steam(1.35,-1.7,.55,2,.7,"#ffd9b0"); motes(40,"#ffb35a",8)
def harbin():
    sky([(0,"#2a3f8a"),(.45,"#1f2a66"),(1,"#0b1034")],"#8fa5f0",.4); face_light(420,"#ffe6d8"); night(800,"#d9e4ff",1200,"#ff9ad0"); view(dof=.4,pitch=8,cz=2.85,height=7.1); stars(70); sn=mat("#dfe8ff",rough=.7,sss=.5); ground(sn,0,.14,.5)
    ice=lambda c,e=.9: mat(c,rough=.08,coat=1,sss=.3,emit=e); A,B,C,D,E=ice("#5fc8ff"),ice("#b58aff"),ice("#ff7fc0"),ice("#7fffd8"),ice("#ffe07a"); W=mat("#eaf6ff",rough=.1,coat=1,emit=.55)
    def spire(x,y,r,h,m,m2,n=8): cyl((x,y,h/2),r,h,m,seg=n,bevel=.02); [torus((x,y,h*q),r*1.03,.04,W,seg=n) for q in(.33,.66,1)]; [box((x+math.cos(a)*r,y+math.sin(a)*r,h+.08),(.16,.16,.22),W,bevel=.02) for a in [6.283*i/n for i in range(n)]]; lathe([(r*1.02,0),(r*.55,r*1.1),(.02,r*2.9)],m2,(x,y,h+.05),seg=n,smooth=False); ball((x,y,h+r*2.95),.08,E)
    Y=6; box((0,Y+.2,1.1),(4.4,.8,2.2),A,bevel=.03); [box((-2.1+.42*i,Y-.15,2.32),(.24,.3,.28),W,bevel=.02) for i in range(11)]; [box((0,Y-.21,.3+.36*i),(4.4,.01,.02),W,bevel=0) for i in range(6)]; spire(0,Y+.7,.72,3.7,B,C); spire(-1.6,Y+.1,.5,2.9,D,B); spire(1.6,Y+.1,.5,2.9,C,A); spire(-2.7,Y-.2,.42,2.0,B,E); spire(2.7,Y-.2,.42,2.0,A,D)
    ar=[(.55*math.cos(math.pi*i/16),.95+.55*math.sin(math.pi*i/16)) for i in range(17)]; slab([(-.55,0)]+ar[::-1]+[(.55,0)],.2,mat("#2a1f5a",emit=.4),(0,Y-.2,0),bevel=.01); slab([(.75*math.cos(math.pi*i/16),.95+.75*math.sin(math.pi*i/16)) for i in range(17)]+[(-.75,0),(-.55,0)]+ar[::-1]+[(.55,0),(.75,0)],.3,E,(0,Y-.3,0),bevel=.02)
    [box((0,3.4+.26*i,.06+.1*i),(1.5,.28,.14),ice("#9fd8ff",.5),bevel=.02) for i in range(7)]
    for d,c in((-1,"#ff9ac8"),(1,"#8fd8ff")): # ice lanterns along the way
        for y in(-.2,1.4,3.0): box((d*1.45,y,.3),(.42,.42,.6),ice(c,1.4),bevel=.05); lathe([(.3,0),(.02,.3)],W,(d*1.45,y,.6),seg=4,smooth=False)
    # snowman with a fur hat, and a child on skates
    with made() as s_: ball((0,0,.62),.72,sn); ball((0,0,1.6),.52,sn); [ball((d*.18,-.46,1.7),.055,glaze(EYE)) for d in(-1,1)]; lathe([(.075,0),(.006,.42)],mat("#ff8a2a"),(0,-.48,1.58),(95,0,0)); [ball((0,-.72+.03*i,.55+.24*i),.055,mat(EYE)) for i in range(3)]; torus((0,0,1.18),.45,.12,mat("#d8322a",rough=.8)); box((.25,-.45,.9),(.18,.08,.5),mat("#d8322a",rough=.8),(0,-8,0)); h=fuse([ball((0,.02,2.02),(.55,.52,.26)),ball((-.5,0,1.75),(.15,.22,.32)),ball((.5,0,1.75),(.15,.22,.32))],None); fur(h,"#8a5a3a",.1,1600,10); [tube([(d*.6,0,1.0),(d*1.15,-.1,1.35)],.035,mat("#6b4a38"),smooth=False) for d in(-1,1)]
    s_.place((-.75,-1.0,0),(0,0,10),.95); person((.85,-1.0,.05),.62,"#e2382c","#fff",style="twin",arms=((-1.05,1.9),(1.05,2.5)),emit=.1,extra=lambda:[torus((0,.02,3.0),.67,.13,mat("#fff",rough=.9),(6,0,0)),torus((0,0,2.18),.42,.13,mat("#ffd23d",rough=.9))])
    f=ball((0,0,0),1,mat("#ffffff",emit=1.4),seg=8); sprinkle(f,130,(-3,3),(-4,6),(0,6.8),(.015,.05)); [glow((x,4.6,1.2),30,c,.3) for x,c in((-1.6,"#8fc8ff"),(1.6,"#ff9ad0"))]
def xian():
    sky([(0,"#e0803f"),(.4,"#8a3a52"),(1,"#171640")],"#c08a90",.4); night(900,"#ffe0c4",1300,"#ff9a4a"); view(dof=.45,pitch=9,cz=2.85,height=7.1); stars(50); ball((-1.6,26,7.6),1.0,mat("#fff1c9",emit=1.8)); br=mat("#8a7468",vary=.15,vscale=5,rough=.9,bump=.25,bscale=16); ground(mat("#6a5652",vary=.12,rough=.8),0); [box((0,-3+.7*i,.004),(20,.02,.01),mat("#4a3c3a"),bevel=0) for i in range(8)]
    st=mat("#c9a06a",vary=.16,vscale=6,rough=.85,bump=.2,bscale=18); z=1.9; Y=11 # Great Wild Goose Pagoda behind
    for i in range(7): w=2.0-.2*i; h=.72-.045*i; box((1.75,Y,z+h/2),(w,w,h),st,bevel=.015); [box((1.75,Y,z+h+.03*k),(w+.1*(3-k),w+.1*(3-k),.035),st,bevel=.005) for k in range(3)]; box((1.75,Y-w/2-.01,z+h*.42),(.26,.03,.36),mat("#ffb04a",emit=1.8),bevel=.01); z+=h+.09
    lathe([(.5,0),(.12,.35),(.16,.45),(.02,.9)],st,(1.75,Y,z)); 
    ar=[(.62*math.cos(math.pi*i/18),.9+.62*math.sin(math.pi*i/18)) for i in range(19)]; slab([(-4.4,0),(-.62,0)]+ar[::-1]+[(.62,0),(4.4,0),(4.4,2.1),(-4.4,2.1)],1.5,br,(0,5.0,0),bevel=.015); [box((-4.2+.42*i,4.35,2.28),(.26,.28,.36),br,bevel=.02) for i in range(21)]; box((0,5.1,.8),(1.3,.3,1.6),mat("#ff9a3a",emit=.7),bevel=0); torus((0,4.24,.9),.7,.07,mat("#e0b070"),(90,0,0),arc=180); text("长安",(0,4.22,1.84),.17,gold(),depth=.01)
    red=mat("#b5281e",rough=.4,coat=.3); rf=mat("#2f6a5a",rough=.35,coat=.4); rg=gold("#d9a03a")
    with made() as g: hall(3.3,1.6,.95,mat("#d8702e",emit=.3),rf,rg,red,door=mat("#ffa53a",emit=1.1),rh=.4,over=.46,lift=.42,cols=7)
    g.place((-.0,5.0,2.1))
    with made() as g: hall(2.5,1.2,.66,mat("#d8702e",emit=.3),rf,rg,red,door=mat("#ffa53a",emit=1.1),rh=.95,over=.46,lift=.42,cols=6)
    g.place((0,5.0,3.35)); [kit.lantern((x,3.75,2.75),.17,"#ff4a26",5) for x in(-1.6,-.8,.8,1.6)]; [ (tube([(d*2.2,1.8,0),(d*2.2,1.8,2.9)],.05,red,smooth=False),[kit.lantern((d*2.2,1.8,2.7-.72*i),.27,"#ff4a26",3.2,tassel=i==2) for i in range(3)]) for d in(-1,1)]
    c="#d9a066"; m=mat(c,rough=.7,sss=.2,vary=.1) # camel of the Silk Road
    with made() as k: fuse([ball((0,.5,1.7),(.55,1.05,.55)),ball((0,.05,2.3),(.33,.36,.4)),ball((0,.85,2.3),(.33,.36,.4)),tube([(0,-.45,1.75),(0,-.95,1.7),(0,-1.1,2.4),(0,-1.15,2.85)],[.38,.27,.22,.24]),ball((0,-1.3,2.95),(.25,.32,.24)),ball((0,-1.62,2.85),(.19,.2,.17))]+[tube([(dx,dy,1.5),(dx,dy-.02,.8),(dx,dy,.1)],[.19,.12,.13]) for dx in(-.3,.3) for dy in(-.1,1.15)],m,.04,6); [ (ball((d*.21,-1.42,3.06),.065,glaze(EYE)),ball((d*.24,-1.08,3.12),(.07,.05,.13),m)) for d in(-1,1)]; box((0,.45,2.18),(.95,.4,.3),mat("#c8322a",rough=.8),bevel=.08); torus((0,-.98,2.2),.25,.05,mat("#c8322a"),(60,0,0)); ball((0,-1.25,2.1),.1,gold()); [ball((d*.62,.45,1.85),(.22,.38,.32),mat("#8a5a3a",rough=.8,vary=.2)) for d in(-1,1)]
    k.place((-.95,-.6,0),(0,0,38),.9); person((.75,-1.0,0),.62,"#c8322a","#ffd98a",style="lady",female=True,arms=((-1.05,1.5),(1.0,2.3)),emit=.08); glow((0,3.2,1.0),40,"#ff9a3a",.3); motes(40,"#ffc06a",8)
def beijing():
    sky([(0,"#fff0c4"),(.5,"#ffdf98"),(1,"#f0a64a")],"#ffecc6",.88); lamp((-6,-8,10),1250,"#fff3da",3); lamp((6,8,8),1200,"#ffcf88",4); view(dof=.45,pitch=9,cz=2.8,height=7.1); ball((1.4,28,7.6),1.9,mat("#fffbe0",emit=1.4)); kit.water(color="#dfa850",waves=.06,z=0); g=gold("#ffc23a",rough=.25); red=mat("#c8281c",rough=.4,coat=.3); yl=mat("#f0a52a",rough=.28,metal=.3,coat=.5); yd=mat("#c9801c",rough=.3,metal=.3); br=mat("#c98a52",vary=.12,vscale=5,rough=.85); st=mat("#fff0d6",rough=.7)
    X,Y=-.1,5.0; box((X,Y,.95),(3.6,3.2,1.9),br,bevel=.02); [box((X,Y-1.61,.25+.24*i),(3.6,.01,.014),mat("#a8703f"),bevel=0) for i in range(7)]; box((3.9,Y+.4,.75),(4.6,1.6,1.5),br,bevel=.02); [box((X-1.65+.33*i,Y-1.5,2.0),(.2,.16,.24),br,bevel=.02) for i in range(11)]; box((X,Y,2.0),(3.0,2.6,.18),st,bevel=.02)
    # corner tower: crossed roofs
    with made() as q: hall(1.9,1.9,.75,mat("#d8502e",emit=.1),yl,yd,red,door=mat("#ffb04a",emit=.4),rh=.36,over=.42,lift=.42,cols=5)
    q.place((X,Y,2.08)); [ (lambda q_:q_.place((X+dx,Y+dy,2.08)))(w_) for w_,dx,dy in()]
    for dx,dy in((-1.05,0),(1.05,0),(0,-1.05)):
        with made() as q: hall(1.15,1.15,.62,mat("#d8502e",emit=.1),yl,yd,red,door=mat("#ffb04a",emit=.4),rh=.42,over=.32,lift=.36,cols=3)
        q.place((X+dx,Y+dy,2.08))
    with made() as q: hall(1.55,1.55,.42,mat("#2f6f8a",emit=.08),yl,yd,red,rh=.34,over=.4,lift=.4,cols=5)
    q.place((X,Y,3.15))
    with made() as q: hall(1.15,1.15,.36,mat("#2f6f8a",emit=.08),yl,yd,red,rh=.95,over=.42,lift=.42,cols=4)
    q.place((X,Y,3.8)); lathe([(.12,0),(.2,.1),(.08,.26),(.15,.4),(.02,.75)],g,(X,Y,5.05))
    [tree(x,y,0,s,c) for x,y,s,c in((-3.0,3.6,1.0,"#f0b03a"),(2.9,3.0,.9,"#e8903a"),(-2.6,6.5,1.3,"#f5c050"))]; willow(2.75,1.2,1.35,"#d9c050"); box((0,1.6,.05),(9,1.2,.3),st,bevel=.03)
    # tricycle of the hutongs and sugar-glazed fruit
    k=mat("#a8241c",rough=.3,coat=.6); bk=mat("#4a2418")
    with made() as t:
        [ (torus((x,y,.5),.48,.04,bk,(90,0,0)),[tube([(x,y,.5),(x+.46*math.cos(a),y,.5+.46*math.sin(a))],.008,g,smooth=False,res=1) for a in [i*.5236 for i in range(12)]]) for x,y in((1.35,0),(-.7,-.42),(-.7,.42))]; box((-.65,0,.75),(1.0,.72,.14),k,bevel=.05); box((-1.1,0,1.1),(.14,.72,.65),k,(0,-10,0),bevel=.05); box((-.6,0,.86),(.8,.64,.12),mat("#ffd24a",rough=.7),bevel=.05); [tube([(-1.1,y,1.35),(-1.05,y,2.05),(-.1,y,2.12)],.025,g) for y in(-.36,.36)]; box((-.6,0,2.12),(1.35,.9,.06),k,bevel=.03); [box((-.6,d*.46,2.02),(1.35,.02,.16),mat("#ffd24a"),bevel=0) for d in(-1,1)]; tube([(-.1,0,.8),(.5,0,.65),(1.0,0,1.1),(1.35,0,.5)],.04,k); tube([(1.0,0,1.05),(.95,0,1.45)],.03,g,smooth=False); tube([(.8,-.28,1.5),(.95,0,1.45),(.8,.28,1.5)],.03,bk); ball((.3,0,1.05),(.2,.12,.06),bk); tube([(.32,0,.7),(.3,0,1.05)],.03,g,smooth=False)
    t.place((-.95,-.75,.0),(0,0,-16),.88)
    b=glaze("#e01f22",rough=.05,sss=.35)
    for x,y,a in((1.25,-1.5,-8),(1.65,-1.35,10)):
        with made() as q: tube([(0,0,-1.0),(0,0,2.35)],.025,mat("#fff1cf"),smooth=False); [ball((0,0,.1+i*.44),(.25,.25,.24),b) for i in range(5)]; [ball((-.1,-.19,.2+i*.44),.045,mat("#fff",emit=1.2),seg=8) for i in range(5)]
        q.place((x,y,.85),(0,a,0),.78)
    [kit.cloud(x,14,z,s,mat("#fff3da",rough=.95,sss=.5),i) for i,(x,z,s) in enumerate(((-2.8,6.8,1.2),(3.0,5.4,1.0)))]; birds(((-1.7,5.3,1.1),(-1.2,5.6,1),(-2.1,5.6,.9)),"#a8602c"); motes(46,"#fff0a8",5)
def shanghai():
    sky([(0,"#ffe2a4"),(.45,"#fff0c6"),(1,"#f0a54c")],"#ffeecb",.88); lamp((-6,-8,10),1250,"#fff3da",3); lamp((6,8,8),1300,"#ffcf88",4); view(dof=.4,pitch=6,cz=2.9,height=7.2); ball((-1.2,30,7.6),2.7,mat("#fffbe0",emit=1.3)); g=gold("#ffc23a",rough=.22); gg=lambda c,e=0: mat(c,rough=.16,metal=.55,coat=.8,emit=e); W=mat("#fff6d0",emit=1.6); Y=5
    v=[];f=[]; N=48;K=48 # the twisted tower
    for i in range(K+1):
        t=i/K; sc=.72*(1-.42*t)
        for j in range(N): a=6.283*j/N; rr=sc*(1+.13*math.cos(3*a)-.12*math.exp(-((a-1.5)*4)**2)); b=a+t*2.1; v.append((-.35+math.cos(b)*rr,Y+math.sin(b)*rr,-.6+6.9*t))
    for i in range(K):
        for j in range(N): f.append((i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j))
    me=bpy.data.meshes.new("t"); me.from_pydata(v,[],f); me.update(); _obj(me,gg("#ffd98a")); [torus((-.35,Y,-.6+6.9*t),.72*(1-.42*t)*1.03,.014,W,seg=44) for t in [i/20 for i in range(1,20)]]
    slab([(-.52,-.6),(.52,-.6),(.42,4.1),(.25,5.1),(-.25,5.1),(-.42,4.1)],.6,gg("#f0a54a"),(1.25,Y+.5,0),bevel=.03,holes=[[(-.24,4.15),(.24,4.15),(.17,4.75),(-.17,4.75)]]); [box((1.25,Y+.19,.2+.35*i),(.86-.012*i,.01,.03),W,bevel=0) for i in range(11)]
    z=-.6
    for i in range(7): w=.95-.09*i; h=.95-.07*i; box((-1.95,Y+.3,z+h/2),(w,w,h),gg("#ffcf70"),bevel=.03); [box((-1.95+d*w*.5,Y+.3-w*.5,z+h),(.09,.09,.34),g,bevel=.01) for d in(-1,1)]; [box((-1.95,Y+.3-w/2-.006,z+.15+.2*k),(w*.8,.01,.035),W,bevel=0) for k in range(int(h/.2))]; z+=h
    lathe([(.14,0),(.02,.9)],g,(-1.95,Y+.3,z))
    r=mat("#e2402f",rough=.15,coat=1,metal=.2); X2,Y2=2.0,3.4; [tube([(X2+dx,Y2+dy,-.6),(X2+dx,Y2+dy,3.9)],.07,g,smooth=False) for dx,dy in((-.12,-.07),(.12,-.07),(0,.13))]; ball((X2,Y2,1.55),.56,r); ball((X2,Y2,3.35),.4,r); ball((X2,Y2,4.1),.15,r); [ball((X2,Y2-.08,2.25+.27*i),.13,r,seg=16) for i in range(3)]; lathe([(.07,0),(.04,.5),(.008,1.25)],g,(X2,Y2,4.15)); [torus((X2,Y2,z_),q,.018,W) for z_,q in((1.55,.57),(1.4,.55),(1.7,.55),(3.35,.41))]
    [tower(x,y,w,h,c,"#fff6d0",1.4,lit=.45,cap=k) for x,y,w,h,c,k in((-2.9,4.4,.7,2.6,"#f0b45a",None),(-1.1,3.8,.6,2.2,"#ffd58a","dome"),(.45,3.9,.6,2.6,"#f5c06a",None),(2.9,4.6,.7,3.2,"#ffd080","spire"),(.2,7.5,.7,4.4,"#ffe0a0",None))]
    cm=mat("#fff6e4",rough=.95,sss=.55); [kit.cloud(x,y,z_,s,cm,i) for i,(x,y,z_,s) in enumerate(((-1.9,1.6,-.15,1.2),(1.8,1.4,-.3,1.25),(0,1.0,-.45,1.3),(-2.7,3.0,.55,.7),(2.9,2.6,.4,.65),(.4,2.6,.1,.8),(-.9,-.5,-1.0,1.4),(1.3,-.7,-1.05,1.4),(-2.5,9,5.0,1.0),(2.7,9,5.8,1.0)))]
    with made() as p: # plane
        w=mat("#fffdf4",rough=.2,coat=.8); fuse([ball((0,0,0),(1.0,.17,.17)),ball((.75,0,.04),(.45,.1,.1))],w,.025,4); slab([(-.1,0),(.25,0),(.5,-.95),(.35,-.95)],.03,w,(0,0,-.03),(90,0,0),bevel=.005); slab([(-.1,0),(.25,0),(.5,.95),(.35,.95)],.03,w,(0,0,-.03),(90,0,0),bevel=.005); slab([(.8,.05),(1.05,.05),(1.2,.5),(1.05,.5)],.03,mat("#e2402f",coat=.6),bevel=.005); [ball((-.6+.13*i,-.165,.04),.025,mat("#7a4a2a"),seg=8) for i in range(9)]
    p.place((1.35,-.2,5.55),(18,12,10),.62); motes(50,"#fff0a8",5); [tube([(2.1+.0,-.1,5.35),(2.9,.1,5.15)],[.03,.003],mat("#fff",emit=.5,alpha=.7)) for _ in(0,)]
