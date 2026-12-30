from kit import *
from kit import _obj
FAM="food"; ORDER="rice noodles egg baozi tofu tea dumpling hotpot mooncake tanghulu zongzi duck".split()
def table(c="#e9b98a",s=((0,"#f6dcc0"),(.5,"#fbead2"),(1,"#f3cfa6")),pitch=26,cz=1.5,h=6.4,wood=True):
    sky(list(s),"#fff3e2",.9); day(1050); view(dof=.45,pitch=pitch,cz=cz,height=h); ground(mat(c,rough=.6,vary=.12 if wood else .04,vscale=.6),0)
    if wood:
        for i in range(-6,14): box((0,-3+i*1.1,.003),(60,.025,.01),mat("#c78f5f"),bevel=0)
def bowl(x,y,r,c="#fdfaf2",band="#d8452e",inside=None,h=.75):
    k=glaze(c); lathe([(r*.42,0),(r*.45,.12*h/.75),(r*.72,.28*h/.75),(r*.93,.62*h/.75),(r,h),(r*.95,h),(r*.87,.6*h/.75),(r*.6,.27*h/.75),(.01,.2*h/.75)],k,(x,y,0)); torus((x,y,h),r*.975,.035,glaze(band)); torus((x,y,h*.55),r*.88,.03,glaze(band))
def steam(x,y,z,n=3,s=1,c="#ffffff"):
    m=mat(c,emit=.9,alpha=.2,rough=1)
    for i in range(n):
        a=x+(i-(n-1)/2)*.55*s; q=R.uniform(0,6); t=tube([(a+.22*s*math.sin(q+k*.9),y,z+k*.42*s) for k in range(7)],[.02,.13*s,.17*s,.1*s,.01],m); t.visible_shadow=False
def sticks(x,y,z,rot,c="#a63a26",L=4.4):
    with made() as g:
        for d in(-.13,.13): tube([(-L/2,d*1.5,0),(L/2,d*.6,0)],[.075,.045],glaze(c),smooth=False); tube([(-L/2,d*1.5,0),(-L/2+.5,d*1.47,0)],.08,gold(),smooth=False)
    g.place((x,y,z),rot)
def dish(x,y,r,c="#fdfaf2",band="#2f63bd"): lathe([(.01,.05),(r*.6,.05),(r*.9,.14),(r,.24),(r*.97,.27),(r*.85,.18),(r*.55,.11),(.01,.1)],glaze(c),(x,y,0)); torus((x,y,.255),r*.985,.028,glaze(band))
def leafs(n,xr,yr,z,c="#5fae45",s=(.1,.2)): sprinkle(petal(1,.4,mat(c,sss=.2),.2,.55),n,xr,yr,(z,z+.06),s)
def rice():
    table(); bowl(0,.4,1.9,h=1.35); w=mat("#fffdf6",rough=.45,sss=.3,emit=.12); g=ball((0,0,0),(1,.34,.34),w,seg=10)
    ball((0,.4,1.15),(1.72,1.72,1.25),w)
    for i in range(3200): a=R.uniform(0,6.283); u=R.uniform(.0,1); r=math.sqrt(1-u*u); copy(g,(math.cos(a)*r*1.72,.4+math.sin(a)*r*1.72,1.17+u*1.27),(R.uniform(0,360),R.uniform(-40,40),R.uniform(0,360)),R.uniform(.11,.14))
    for _ in range(26): copy(g,(R.uniform(-2.4,2.4),R.uniform(-2,-1.4),.06),(0,0,R.uniform(0,360)),.11)
    g.hide_render=True; sticks(.2,-1.75,.08,(0,0,6)); steam(0,.6,2.6,3,1.1)
    for i in range(16): a=i*.7; ball((.05+.14*math.cos(a)*(i%3),.1+.14*math.sin(a)*(i%3),2.42),.05,mat("#2a2320"),seg=8)
    for x in(-2.2,2.3): 
        for k in range(5): tube([(x,2.5,0),(x+.1*k-.2,2.5,1.8),(x+.5*(k-2),2.3,3.0),(x+.8*(k-2),2.1,2.6)],[.03,.02,.01],mat("#cfae4a"),res=2); [ball((x+(.5+.3*q/7)*(k-2),2.3-.03*q,3.0-.4*q/7),(.05,.05,.11),mat("#e9c35a"),seg=8) for q in range(8)]
def noodles():
    table("#e7b48a"); bowl(0,.4,2.1,"#d9402c","#ffd36a",h=1.35); cyl((0,.4,1.08),1.9,.05,glaze("#e8a34a",rough=.06,trans=.1)); n=mat("#ffe08a",rough=.3,sss=.4,coat=.4)
    for i in range(46):
        a=R.uniform(0,6.28); r=R.uniform(.3,1.3); z=1.1+R.uniform(0,.5)*(1.4-r); p=[(math.cos(a+t*.7)*r*(1+.12*math.sin(t*2+i)),.4+math.sin(a+t*.7)*r,z+.1*math.sin(t*1.7+i)) for t in range(7)]; tube(p,.065,n,res=3)
    ball((-.8,-.35,1.38),(.5,.42,.18),mat("#fffdf5",rough=.3,sss=.4)); ball((-.8,-.4,1.5),(.27,.25,.15),mat("#ff9f1c",rough=.15,coat=1,sss=.3))
    for i in range(3): slab([(-.55,-.2),(.55,-.2),(.6,.2),(-.6,.2)],.1,clay("#b9634a",vary=.3,vscale=5),(.75,.25+.28*i,1.5),(-62,0,-14),.8,.04)
    for i in range(26): torus((R.uniform(-1.1,1.1),R.uniform(-.7,1.6),1.62+R.uniform(-.1,.02)),.075,.028,mat("#6cc04a",sss=.3),(R.uniform(-40,40),R.uniform(-40,40),0),seg=12)
    for k in range(4): o=petal(1.1,.3,mat("#4e9f3d",sss=.3),.3,.5); o.location=(1.0+.1*k,.9,1.3); o.rotation_euler=rad(40+k*8,0,-70+k*26)
    p=[]; 
    for i in range(9): tube([(.35+i*.05,-.2,1.5),(.42+i*.04,-.3,3.0),(.55+i*.03,-.35,4.45),(.6+i*.035,-.1,4.62),(.62+i*.04,.1,4.3)],.06,n,res=3)
    for d in(0,.24): tube([(.1,-.45+d,4.4),(3.4,-.9+d*1.3,5.2)],[.05,.08],glaze("#7c2a1e"),smooth=False)
    steam(-.7,.8,2.2,2,1.2)
def egg():
    table("#e9d3a2",((0,"#f4e6c4"),(.5,"#fdf3dc"),(1,"#f3deb0")),16,2.2,6.4,False); st=mat("#d9a850",vary=.3)
    for i in range(420): a=R.uniform(0,6.283); r=R.uniform(1.25,2.15); z=.2+R.uniform(0,.85)*(r-.8); d=a+1.57+R.uniform(-.4,.4); l=R.uniform(.5,.95); x,y=math.cos(a)*r,math.sin(a)*r*.95+.5; tube([(x-math.cos(d)*l,y-math.sin(d)*l*.9,z+R.uniform(-.15,.15)),(x,y,z+R.uniform(0,.12)),(x+math.cos(d)*l*.9,y+math.sin(d)*l*.85,z+R.uniform(-.15,.2))],.03,st,res=1)
    E=[(0,.35),(.35,.08),(.72,.45),(.9,1.0),(.82,1.6),(.55,2.12),(.2,2.38),(.01,2.4)]; E=[(.01,0)]+E[1:]
    for x,y,z,r,c,s in((-.9,.5,.45,(8,-16,0),"#f3c9a0",.95),(.95,.55,.45,(6,14,0),"#fbe9d3",.95),(0,-.15,.5,(-4,3,0),"#e9ae7d",1.12)): lathe(E,mat(c,rough=.5,sss=.35,vary=.06,vscale=9),(x,y,z),r,s)
    with made() as g:
        yl="#ffd84a"; b=fuse([ball((0,0,.75),(.8,.75,.7)),ball((0,-.1,1.65),(.62,.6,.58))],None); fur(b,yl,.08,5000,12)
        for s in(-1,1): f=ball((s*.8,0,.85),(.16,.4,.42),rot=(0,-s*24,0)); fur(f,"#ffcb2e",.07,900,10); ball((s*.24,-.68,1.75),(.085,.06,.1),glaze(EYE)); ball((s*.24-.03,-.735,1.79),.025,mat("#fff",emit=3)); ball((s*.4,-.6,1.58),(.09,.04,.06),mat("#ff9a6b"))
        lathe([(.12,0),(.07,.12),(.005,.26)],glaze("#ff8f1f"),(0,-.62,1.62),(100,0,0))
        for a in(-20,0,20): tube([(0,0,2.18),(math.sin(math.radians(a))*.2,0,2.48)],[.04,.01],mat(yl),smooth=False)
    g.place((1.22,-1.55,.0),(0,0,-18),.72)
    petals(18,"#fff",zr=(2,6.5))
def bun(x,y,z,s=1):
    m=mat("#fffaf0",rough=.55,sss=.6)
    with made() as g:
        lathe([(.01,0),(.75,.02),(1,.28),(.93,.6),(.55,.86),(.22,.97),(.1,.93),(.01,.88)],m,flutes=0)
        for i in range(14): a=i/14*6.283; tube([(math.cos(a+q*.28)*r,math.sin(a+q*.28)*r,h) for q,(r,h) in enumerate(((.88,.62),(.62,.84),(.36,.98),(.14,1.04)))],[.012,.075,.06,.05],m,res=3)
    g.place((x,y,z),(R.uniform(-4,4),0,R.uniform(0,90)),s)
def baozi():
    table("#dfae7c",pitch=30,cz=1.3); bw=mat("#dcae66",vary=.25,vscale=6,rough=.55)
    for z in(0,.95): torus((0,.8,.12+z),2.3,.13,mat("#b98545")); lathe([(2.25,0),(2.33,.4),(2.25,.8)],bw,(0,.8,.08+z)); torus((0,.8,.85+z),2.3,.12,mat("#b98545"))
    cyl((0,.8,1.35),2.2,.1,mat("#f1d9a5",vary=.15)); 
    for x,y in((0,.7),(-1.25,.05),(1.25,.05),(-1.15,1.6),(1.15,1.65),(0,2.25),(0,-.75)): bun(x,y,1.4,.68)
    steam(0,.9,2.5,4,1.35); dish(-1.9,-1.75,.62); cyl((-1.9,-1.75,.17),.45,.04,glaze("#3b1710"),bevel=0); sticks(1.0,-1.95,.1,(0,0,-10),L=3)
def tofu():
    table("#a9cfa6",((0,"#cfe6cd"),(.5,"#eef6e4"),(1,"#bfe0c6")),wood=False); dish(0,.4,2.4,"#fdfaf2","#3a8f6f"); t=mat("#fff8e6",rough=.35,sss=.7,coat=.3)
    for x,y,z,r in((-.85,-.1,.65,8),(.8,-.15,.65,-10),(0,1.15,.65,3),(-.05,.35,1.72,20)): box((x,y,z),(1.35,1.35,1.0),t,(0,0,r),bevel=.12,seg=5)
    s=mat("#8a3517",rough=.05,coat=1,alpha=.93); fuse([ball((-.05,.3,2.25),(.62,.55,.08)),ball((.35,-.25,2.2),(.24,.3,.1)),tube([(.4,-.38,2.2),(.44,-.5,1.7),(.42,-.55,1.35)],[.13,.09,.11]),tube([(-.4,-.2,2.23),(-.5,-.3,1.9)],[.12,.1])],s,.035,5)
    for i in range(30): torus((R.uniform(-.6,.6),R.uniform(-.2,.85),2.36),.08,.028,mat("#6cc04a",sss=.3),(R.uniform(-50,50),R.uniform(-50,50),0),seg=12)
    for i in range(9): torus((R.uniform(-.5,.4),R.uniform(-.1,.7),2.38),.09,.035,glaze("#e23b2a"),(R.uniform(-50,50),20,0),seg=12)
    for x,y in((-2.1,-1.5),(-1.75,-1.8),(-2.35,-1.85),(2.1,-1.6),(2.35,-1.3),(1.9,-1.95)): ball((x,y,.15),(.2,.15,.15),mat("#f0d79a",rough=.4,coat=.3))
    steam(.1,.6,2.6,2,.9); leafs(14,(-2.6,2.6),(-2.2,-1.5),.05)
def tea():
    table("#c9d99a",((0,"#dfe8bd"),(.5,"#f2f5dd"),(1,"#c3dfb7")),20,1.9,6.4,False); c=glaze("#4f9d84",vary=.18); 
    lathe([(.8,0),(1.3,.35),(1.5,.95),(1.32,1.6),(.85,1.95),(.72,1.98)],c,(-.25,.8,.12)); lathe([(.8,0),(.62,.22),(.2,.36),(.12,.42),(.2,.55),(.17,.68),(.01,.72)],c,(-.25,.8,2.08)); torus((-.25,.8,2.08),.8,.05,gold())
    tube([(1.0,.75,.75),(1.65,.6,1.1),(1.95,.5,1.75),(2.2,.42,2.05)],[.34,.2,.15,.13],c); tube([(-1.35,.85,1.75),(-2.2,.9,2.0),(-2.35,.9,1.2),(-1.55,.85,.55)],.13,c)
    for x,y in((-1.35,-1.35),(1.25,-1.4)):
        lathe([(.24,0),(.3,.1),(.55,.35),(.66,.66),(.61,.66),(.48,.36),(.01,.18)],c,(x,y,.12)); cyl((x,y,.62),.55,.03,glaze("#c99a2e",rough=.04),bevel=0); dish(x,y,.85,"#f5f1de","#4f9d84"); steam(x,y,.9,2,.65)
    fl=mat("#fff6e6",sss=.4)
    flower((-.25,-.68,1.15),.42,mat("#ffd6de",sss=.4),mat("#f2b632"),5,(82,0,0),20)
    leafs(60,(-2.8,2.8),(-2.4,-.6),.03,"#4f8f3a",(.14,.24)); steam(2.3,.4,2.3,1,1)
    for s in(-1,1):
        for k in range(6): o=petal(1.4,.35,mat("#5aa648",sss=.3),.3,.5); o.location=(s*2.6,2.6,.2+.7*k); o.rotation_euler=rad(30,0,s*(60+R.uniform(-30,30)))
def dumpling(): import pilot; pilot.dumplings()
def hotpot():
    table("#d9e2ee",((0,"#c7d6ea"),(.5,"#e6eef8"),(1,"#b8cbe4")),34,1.0,6.8,False); g=gold("#e5a24a",rough=.28); X,Y=0,.7
    lathe([(1.0,0),(1.4,.1),(2.05,.55),(2.2,1.15),(2.28,1.2),(2.1,1.2),(1.95,.7),(.9,.55)],g,(X,Y,0)); lathe([(.75,.5),(.62,1.3),(.5,2.0),(.58,2.05),(.42,2.05),(.4,1.0)],g,(X,Y,0)); glow((X,Y,1.7),60,"#ff7a2a"); cyl((X,Y,1.6),.4,.1,mat("#ff6a1f",emit=4),bevel=0)
    r=slab([(math.cos(a/36*6.283)*r,math.sin(a/36*6.283)*r) for r in(1,) for a in range(37)][:-1],.02,None); bpy.data.objects.remove(r)
    lathe([(.6,0),(2.05,0),(2.05,.03),(.6,.03)],glaze("#d5381c",rough=.05),(X,Y,.95),smooth=False)
    def ar(a,q=1.35): a=math.radians(a); return X+math.cos(a)*q,Y+math.sin(a)*q
    for i in range(26): x,y=ar(R.uniform(0,360),R.uniform(.8,1.9)); tube([(x-.12,y,1.02),(x,y+.05,1.05),(x+.14,y-.04,1.02)],[.05,.03],glaze("#b3160f"),res=2)
    for a in(20,60,200,250,300,330,120,150): x,y=ar(a,R.uniform(1.0,1.75)); torus((x,y,1.04),.2,.06,mat("#f3b59a",rough=.4,sss=.4),(R.uniform(-25,25),R.uniform(-25,25),0))
    for a in(40,100,175,225,280): x,y=ar(a,1.4); ball((x,y,1.05),.22,mat("#fff2dc",rough=.4,sss=.5))
    for a in(0,80,140,265,310): 
        x,y=ar(a,1.6); 
        for k in range(4): o=petal(.7,.24,mat("#63b24a",sss=.3),.4,.5); o.location=(x,y,1.02); o.rotation_euler=rad(35,0,R.uniform(0,360))
    for a in(190,350): x,y=ar(a,1.25); cyl((x,y,1.05),.08,.18,mat("#fff4df")); ball((x,y,1.18),(.24,.24,.13),clay("#a8734a"))
    for s in(-1,1): torus((X+s*2.4,Y,1.0),.3,.06,g,(90,0,0))
    dish(-1.7,-1.95,.75); 
    for i in range(9): slab([(-.3,-.1),(.3,-.12),(.33,.1),(-.3,.12)],.03,mat("#e0635a",vary=.5,color2="#fff0e6",vscale=7),(-1.7+.5*math.cos(i*.7),-1.95+.42*math.sin(i*.7),.32),(-65,0,i*40),.9,.012)
    dish(1.75,-1.95,.6); cyl((1.75,-1.95,.18),.44,.03,glaze("#c98a4b"),bevel=0); sticks(.2,-2.55,.1,(0,0,4),"#2b4d94",2.4); steam(0,1.0,1.7,4,1.2)
def mooncake():
    sky([(0,"#c6d6ee"),(.5,"#e6eefa"),(1,"#a5bfe4")],"#f1f5fd",.85); day(1000); view(dof=.45,pitch=24,cz=1.5,height=6.4); ground(mat("#d7e3f3",rough=.7,vary=.05),0); ball((1.4,30,17.5),3.6,mat("#fff7d8",emit=1.15)); 
    dish(0,.6,2.35)
    def cake(x,y,z,s,rot=(0,0,0),f=0):
        c=mat(["#d98a3d","#c9762f","#e39a4c"][f],rough=.38,coat=.35,sss=.2,vary=.18,vscale=2)
        with made() as g:
            lathe([(.01,0),(.9,0),(1,.1),(1,.55),(.9,.66),(.01,.66)],c,smooth=False,flutes=12,fdepth=.045,seg=96); torus((0,0,.67),.8,.045,c); torus((0,0,.67),.3,.04,c)
            for i in range(8): a=i/8*6.283; p=slab([(0,.0),(.13,.17),(0,.42),(-.13,.17)],.06,c,round_=True); p.rotation_euler=(-math.pi/2,0,a); p.location=(-math.sin(-a)*.0+math.cos(a+1.57)*.33,math.sin(a+1.57)*.33,.68)
            ball((0,0,.67),(.16,.16,.07),c,seg=16)
        g.place((x,y,z),rot,s)
    cake(-1.0,.15,.18,.98,(0,0,10)); cake(1.0,.15,.18,.98,(0,0,30),1); cake(0,1.65,.18,.98,f=2); cake(0,.75,.86,.98,(0,0,15))
    for x,s in((-1.9,1),(1.95,-1)): bowl(x,-1.65,.55,"#f7fbff","#2f63bd",h=.5); cyl((x,-1.65,.42),.48,.02,glaze("#d8a43a",rough=.05),bevel=0)
    m=mat("#fff",rough=.7,sss=.4)
    br=[]; branch((3.3,1.5,4.6),(-1,0,.15),2.6,.09,mat("#6e4d39"),2,br,.25)
    for p in br: [flower((p.x+R.uniform(-.2,.2),p.y-.1,p.z+R.uniform(-.2,.2)),R.uniform(.12,.2),mat("#ffc44d",sss=.3),mat("#ff9a1f"),4,(R.uniform(40,90),0,R.uniform(0,90))) for _ in range(4)]
    petals(20,"#ffc44d",s=(.08,.12))
def tanghulu():
    sky([(0,"#dfeafa"),(.5,"#eef4fd"),(1,"#a8c8ec")],"#f2f7ff",.85); day(1100); view(dof=.4); ground(mat("#fbfdff",sss=.4,bump=.1,bscale=30),0,.12)
    st=mat("#e0b060",vary=.3); 
    cyl((0,1.2,1.0),.09,4,mat("#8a5a36")); lathe([(.8,0),(1.0,.4),(1.0,1.7),(.75,2.1),(.1,2.2)],st,(0,1.2,2.0)); [torus((0,1.2,2.2+.45*k),1.02,.05,mat("#c8372a")) for k in range(4)]
    b=glaze("#e01f22",rough=.05,sss=.35); sug=mat("#ff9a80",rough=.02,trans=.9,coat=1); lf=mat("#fff1cf")
    def stick(x,y,z,rot,s=1,n=6):
        with made() as g:
            tube([(0,0,-1.1),(0,0,n*.52+.05)],.03,lf,smooth=False)
            for i in range(n): r=.29-.016*abs(i-n*.35); ball((0,0,.1+i*.52),(r,r,r*.95),b); torus((0,0,.1+i*.52+r*.9),.05,.02,mat("#7a4a22"),seg=10); ball((-r*.45,-r*.75,.2+i*.52),r*.17,mat("#fff",emit=1.2),seg=10)
            lathe([(.1,0),(.2,.03),(.22,.06),(.01,.09)],mat("#ff8a5c",rough=.05,coat=1),(0,0,n*.52-.05))
        g.place((x,y,z),rot,s)
    for i,(z,a) in enumerate(((2.4,-62),(2.5,60),(3.3,-46),(3.4,45),(4.0,-22),(4.05,20))): stick(math.sin(math.radians(a))*1.0,.7,z,(12,a,0),.62)
    stick(-.75,-1.5,1.5,(4,-9,0),1.12); stick(.75,-1.7,1.4,(4,8,0),1.12)
    f=ball((0,0,0),1,mat("#ffffff",emit=.6),seg=8); sprinkle(f,130,(-3,3),(-4,6),(0,6.6),(.02,.055))
def zongzi():
    table("#cfe0ee",((0,"#c3d9ec"),(.5,"#e3eef8"),(1,"#b4d0ea")),28,1.35,6.3,False); bw=mat("#d9a860",vary=.25,vscale=6)
    lathe([(2.2,0),(2.4,.3),(2.3,.35),(2.1,.12),(.01,.1)],bw,(0,.7,0)); torus((0,.7,.33),2.36,.08,mat("#b98545"))
    lm=mat("#4f8f3c",rough=.45,vary=.35,vscale=3,coat=.25)
    def z(x,y,s,rot,open_=False,k=0):
        with made() as g:
            v=[(-1,-.75,0),(1,-.75,0),(0,1.0,0),(0,0,1.55)]; me=bpy.data.meshes.new("t"); me.from_pydata(v,[],[(0,2,1),(0,1,3),(1,2,3),(2,0,3)]); me.update(); o=_obj(me,lm if not open_ else mat("#fff3d9",rough=.4,sss=.6,vary=.1)); 
            a=o.modifiers.new("b","BEVEL"); a.width=.22; a.segments=6; a.limit_method="NONE"
            if not open_:
                for j in range(5): t=j/4; tube([(-1+.25*j*.9,-.78+.02*j,.08),(-.62+.2*j,-.66,.5),(-.28+.12*j,-.4,1.0)],[.02,.012],mat("#6fae52"),res=2)
                cs=["#d8322a","#f3c14b","#e86fa0"][k%3]; 
                for h in(.35,.62,.9): f=1-h/1.6; tube([(-1.0*f,-.77*f,h),(1.0*f,-.77*f,h),(0,1.0*f,h)],.035,mat(cs),closed=True,smooth=False)
                for s_ in(-1,1): torus((s_*.2,-.72,.62),.17,.035,mat(cs),(90,s_*20,0),seg=20); tube([(0,-.72,.6),(s_*.18,-.85,.2)],.03,mat(cs),smooth=False)
            else:
                ball((.0,-.45,.85),(.24,.15,.2),glaze("#a8281c")); 
                for a,l in((-120,1.7),(-60,1.7),(170,1.6),(10,1.6)): p=petal(l,.5,mat("#5da046",rough=.45),-.12,.5); p.rotation_euler=rad(4,0,a-90); p.location=(0,0,.02)
        g.place((x,y,.15),rot,s)
    z(-1.05,.2,.98,(0,0,14)); z(1.1,.15,.98,(0,0,-16),k=1); z(0,1.75,.95,(0,0,6),k=2); z(.05,-1.55,.72,(0,0,0),True); steam(0,1.2,1.9,3,1.1)
    for x in(-2.1,2.15): 
        for k in range(4): o=petal(2.4,.28,lm,.12,.5); o.location=(x,-2.0+.2*k,.04); o.rotation_euler=rad(3,0,R.uniform(-60,60)+(90 if x<0 else -90))
def duck():
    sky([(0,"#2a0a12"),(.5,"#5c1420"),(1,"#1f0710")],"#9a5a4a",.35); night(900,"#ffd9b0",900,"#ff9a4a"); view(dof=.45,pitch=24,cz=1.6,height=6.4); ground(glaze("#2b1015",vary=.3),0)
    lathe([(.01,.05),(1.8,.05),(2.35,.2),(2.45,.3),(2.3,.28),(1.7,.13),(.01,.12)],glaze("#f6ead2"),(0,.4,0)).scale=(1,.8,1); 
    k=mat("#a8431a",rough=.14,coat=1,sss=.2,color2="#7a2610",vscale=1.6)
    fuse([ball((.1,.5,1.15),(1.65,1.05,.95)),ball((-.8,.45,1.35),(.9,.9,.85)),tube([(-1.1,.4,1.6),(-1.75,.35,2.5),(-1.45,.25,3.3),(-1.0,.15,3.55)],[.5,.27,.22,.28]),ball((-.95,.1,3.6),(.38,.32,.32)),ball((1.6,.5,1.45),(.45,.35,.3)),tube([(.6,-.3,1.0),(1.25,-.6,.85),(1.95,-.55,1.05)],[.45,.3,.13]),tube([(-.9,-.35,1.4),(-.1,-.65,1.15),(.45,-.6,1.3)],[.34,.27,.1])],k,.05,8)
    slab([(0,-.1),(.65,-.14),(.75,0),(.6,.1),(0,.16)],.3,glaze("#c98a2e"),(-.72,.02,3.52),(0,10,-18),1,.06,True); ball((-.83,-.2,3.72),.05,glaze(EYE)); ball((2.05,-.55,1.07),(.17,.13,.13),mat("#f2e2c4"))
    for i in range(16): a=i/16*6.283; o=petal(.75,.3,mat("#4f9d45",sss=.3),.4,.5); o.location=(math.cos(a)*1.75,.4+math.sin(a)*1.3,.25); o.rotation_euler=rad(18,0,math.degrees(a)-90)
    for x,y in((-1.5,-1.0),(1.3,-1.1),(0,-1.25)): flower((x,y,.42),.32,mat("#ff8a5c",sss=.3),mat("#ffd36a"),9,(20,0,0),35,.22,2)
    dish(-1.6,-2.1,.7); [cyl((-1.6,-2.1,.16+.05*i),.52,.035,mat("#fff2d6",vary=.12,vscale=6),bevel=.01) for i in range(5)]; dish(.35,-2.25,.5); cyl((.35,-2.25,.17),.36,.03,glaze("#2a0f0a"),bevel=0)
    for i in range(9): tube([(1.5+.08*i,-2.3,.08+.03*(i%3)),(2.0+.06*i,-1.7,.1)],[.04,.045],mat("#f3f8dc",grad=("y",-2.3,-1.7,"#6cc04a")),smooth=False)
    steam(.3,.8,2.3,3,1.2,"#ffd9b0"); motes(26,"#ffb84d",9)
