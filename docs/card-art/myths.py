from kit import *
from kit import _obj
import kit
from arts import vase
FAM="myths"; ORDER="ghost fairy sword treasure pixiu moonrabbit xuanwu baihu change qilin phoenix wukong".split()
def ghost():
    sky([(0,"#d9d3f0"),(.5,"#ece6f8"),(1,"#a9a6de")],"#f3f0fb",.85); day(850,warm="#f6f2ff"); view(dof=.4); ground(mat("#b7b0d8",rough=.8,vary=.12),0,.12); ball((1.3,26,7.0),2.3,mat("#fffbe8",emit=1.1))
    def gh(x,y,z,s,r,face=1):
        with made() as q:
            m=mat("#ffffff",rough=.5,sss=.6,emit=.12); v=[];f=[]; N=60;K=26
            for i in range(K+1):
                t=i/K; z_=2.0-3.4*t; rr=(math.sin(min(1,t*2.4)*math.pi/2)**.8)*(1.0+.25*max(0,t-.4)); 
                for j in range(N): a=6.283*j/N; w=1+.1*max(0,t-.45)*2*math.sin(a*7+1); v.append((math.cos(a)*rr*w,math.sin(a)*rr*w*.9,z_+(.16*math.sin(a*7)*max(0,t-.7)/.3)))
            for i in range(K):
                for j in range(N): f.append((i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j))
            me=bpy.data.meshes.new("g"); me.from_pydata(v,[],f); me.update(); o=_obj(me,m); a=o.modifiers.new("s","SOLIDIFY"); a.thickness=.05
            [ball((d*1.05,-.25,.35),(.42,.26,.24),m,(0,d*35,0)) for d in(-1,1)]; [ball((d*.34,-.86,.95),(.15,.09,.22),glaze(EYE)) for d in(-1,1)]; [ball((d*.34-.05,-.95,1.05),.045,mat("#fff",emit=3)) for d in(-1,1)]; [ball((d*.6,-.82,.62),(.16,.06,.1),mat("#ffa9b8",sss=.4)) for d in(-1,1)]; ball((0,-.96,.55),(.13,.07,.18),mat("#5b3a5a")); ball((0,-.99,.47),(.08,.05,.08),mat("#ff8fa0"))
        q.place((x,y,z),(0,r,-r),s)
    gh(0,0,2.75,1.45,4); gh(-1.85,2.2,4.6,.55,-14); gh(1.95,2.4,3.9,.5,16); gh(-2.0,-.8,1.2,.38,10)
    tk=mat("#5d5080",rough=.8); [branch((d*3.0,3,-.2),(-d*.25,0,1),4.2,.22,tk,4,None,.3) for d in(-1,1)]
    kit.lantern((1.35,-1.1,1.75),.42,"#ff9a3d",1.2); tube([(1.15,-.5,2.75),(1.5,-1.1,2.45)],.03,mat("#5d5080"),smooth=False)
    [cloud(x,y,.05,s,mat("#efeafb",rough=1,sss=.5),i) for i,(x,y,s) in enumerate(((-1.6,-1.2,.9),(1.7,-1.4,1.0),(0,1.4,1.3),(-2.4,1.5,1.0),(2.5,1.8,1.0)))]; sprinkle(ball((0,0,0),1,mat("#fff8d8",emit=3),seg=8),30,(-2.7,2.7),(-2,5),(.3,6.4),(.02,.05))
def ribbon(pts,c,w=.16,e=.1): return tube(pts,[.02,w,w*.9,w,.01],mat(c,rough=.35,sheen=.6,emit=e,sss=.2),flat=1)
def fairy():
    sky([(0,"#ffe6ea"),(.5,"#fdf1f3"),(1,"#b4d6f2")],"#fff6f7",.88); day(1000); view(dof=.45); [peak(x,y,h,w,mat(c,rough=1),x+6,1.1,.3) for x,y,h,w,c in((-4,20,5,6,"#c9cfe8"),(4,22,6,7,"#b9c4e4"))]; mist(12,1.6,4,"#fff2f4",.85); ground(mat("#fbeef2",emit=.85,rough=1),-.7)
    person((0,0,.75),1.22,"#ffb3c9","#fff6f0",style="lady",female=True,arms=((-1.25,1.6),(1.15,2.3,-.5)),belt="#8fcfd0",sleeve="#ffd3df")
    ribbon([(1.3,-.3,3.4),(2.3,-.1,4.6),(1.4,.4,5.7),(-.4,.6,5.5),(-1.7,.4,5.9),(-2.6,.2,5.2)],"#9fdde0",.17); ribbon([(-1.4,-.4,2.7),(-2.3,-.5,2.0),(-1.7,-.8,1.1),(-2.4,-.8,.3)],"#9fdde0",.17); ribbon([(1.3,-.3,3.4),(2.2,-.6,2.7),(1.7,-.9,1.7),(2.5,-.9,.9)],"#ffd68f",.13)
    pm=mat("#ff9dbb",sss=.4); flower((1.5,-.75,3.7),.42,pm,mat("#ffd24a"),8,(50,0,0),32,.32,2); 
    [cloud(x,y,z,s,None,i) for i,(x,y,z,s) in enumerate(((0,.1,.35,1.6),(-1.9,-.7,.1,1.2),(1.9,-.8,.05,1.25),(-2.2,3,3.9,.9),(2.3,3,5.2,.8)))]
    petals(56,"#ffafc6")
def sword():
    sky([(0,"#dbe6ea"),(.5,"#f0f5f5"),(1,"#a9c6da")],"#f7fbfb",.85); lamp((-6,-8,10),1200,"#fffaf0",3); lamp((6,6,8),700,"#d5ecff",4); view(dof=.45); g=gold(); st=mat("#e6eef4",metal=1,rough=.12); [peak(x,y,h,w,mat(c,rough=1),x+2,1.1,.35) for x,y,h,w,c in((-4,18,6,6,"#b4c8d2"),(4.4,20,7.4,7,"#a3bac8"),(0,30,8.6,11,"#c6d5dc"))]; mist(11,1.6,4,"#f1f6f6",.85); ground(mat("#edf3f3",emit=.85,rough=1),-.6)
    rk=mat("#8d9a9c",color2="#6b7a7e",vscale=1.5,rough=.9,bump=.6,bscale=6)
    for i,(x,y,z,s) in enumerate(((0,.2,.35,(1.7,1.2,.85)),(-1.5,-.5,.05,(.9,.8,.5)),(1.6,-.4,.05,(1.0,.8,.55)),(.3,-1.2,-.05,(.8,.6,.4)))):
        o=ball((x,y,z),1,rk,seg=48); 
        for p in o.data.vertices: p.co*=1+.35*noise.noise(p.co*1.6+Vector((i*3.1,0,0)))
        o.scale=s
    with made() as q:
        v=[(-.27,0,0),(0,-.075,0),(.27,0,0),(0,.075,0),(-.24,0,3.3),(0,-.065,3.3),(.24,0,3.3),(0,.065,3.3),(0,0,3.85)]; me=bpy.data.meshes.new("b"); me.from_pydata(v,[],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,8),(5,6,8),(6,7,8),(7,4,8)]); me.update(); _obj(me,st,smooth=False)
        slab([(-.75,-.02),(-.62,.22),(-.2,.16),(0,.3),(.2,.16),(.62,.22),(.75,-.02),(.3,-.1),(0,-.16),(-.3,-.1)],.24,g,(0,0,-.12),bevel=.06,round_=True); ball((0,-.14,-.02),(.13,.06,.13),mat("#3fc0a0",rough=.1,coat=1)); cyl((0,0,-.72),.12,1.0,mat("#7a1f1a",rough=.5)); [torus((0,0,-.35-.11*i),.125,.022,g) for i in range(8)]; ball((0,0,-1.3),(.2,.17,.2),g); torus((0,0,-1.52),.08,.03,g,(90,0,0))
        for i in range(24): tube([(0,0,-1.55),(.35+R.uniform(-.05,.05),-.1,-1.75),(.7+R.uniform(-.1,.1),-.15,-1.2-R.uniform(.1,.9)*-.0),(.75+R.uniform(-.12,.12),-.15,-.55+R.uniform(-.1,.1))],.013,mat("#d8322a"),res=1)
    q.place((.0,.1,4.35),(4,180,0),1.12)
    w=mat("#ffffff",emit=.8,alpha=.75); [tube([(math.cos(a*.5+p)*(1.3+.05*a),.2+math.sin(a*.5+p)*.9,.8+.34*a) for a in range(13)],[.004,.045,.004],w) for p in(0,2.1,4.2)]; [pine_(x,y,s) for x,y,s in()]; petals(30,"#ffc2cf"); sprinkle(ball((0,0,0),1,mat("#fff",emit=2.5),seg=8),34,(-2,2),(-1.5,1.5),(.6,6),(.015,.04)); [cloud(x,y,z,s,None,i) for i,(x,y,z,s) in enumerate(((-2.3,2,1.6,.9),(2.4,2.5,2.4,.9)))]
def treasure():
    sky([(0,"#f6dfb3"),(.5,"#fdf1d6"),(1,"#efcb90")],"#fff5e0",.9); day(1100); view(dof=.45,pitch=14,cz=2.4,height=6.7); ground(mat("#edd3a0",rough=.9,vary=.12,bump=.15,bscale=25),0,.1); wd=mat("#a8552c",rough=.45,vary=.25,vscale=2,coat=.2); g=gold()
    X=0;Y=1.0; [box((X+a,Y+b,.8),s,wd,bevel=.04) for a,b,s in((0,-.95,(3.4,.14,1.55)),(0,.95,(3.4,.14,1.55)),(-1.65,0,(.14,1.9,1.55)),(1.65,0,(.14,1.9,1.55)),)]; box((X,Y,.1),(3.4,2,.16),wd); [box((x,Y-1.03,.8),(.24,.05,1.6),g,bevel=.015) for x in(-1.55,-.55,.55,1.55)]; [box((0,Y-1.03,z),(3.44,.05,.16),g,bevel=.015) for z in(.12,1.5)]
    with made() as l:
        o=slab([(math.cos(math.pi*i/16)*.98,math.sin(math.pi*i/16)*.8) for i in range(17)]+[(math.cos(math.pi*i/16)*.86,math.sin(math.pi*i/16)*.68) for i in range(16,-1,-1)],3.4,wd,bevel=.02); o.rotation_euler=rad(0,0,90); [slab([(math.cos(math.pi*i/16)*1.02,math.sin(math.pi*i/16)*.84) for i in range(17)]+[(math.cos(math.pi*i/16)*.95,math.sin(math.pi*i/16)*.77) for i in range(16,-1,-1)],.24,g,(x,0,0),(0,0,90),bevel=.015) for x in(-1.55,-.55,.55,1.55)]
    l.place((X,Y+1.35,2.45),(-68,0,0))
    ball((X,Y,.95),(1.55,.85,.75),gold("#e8a92e",rough=.4)); 
    for i in range(170): a=R.uniform(0,6.28); r=R.random()**.6; coin((X+math.cos(a)*1.5*r,Y+math.sin(a)*.82*r,1.02+.72*math.sqrt(max(0,1-r*r))+R.uniform(-.02,.08)),R.uniform(.17,.24),(R.uniform(-40,40),R.uniform(-40,40),R.uniform(0,180)))
    for i in range(24): coin((R.uniform(-2.5,2.5),R.uniform(-2.0,-.25),.1+R.uniform(0,.06)),R.uniform(.18,.25),(R.uniform(-14,14),R.uniform(-14,14),0))
    gem=lambda p,s,c,rot=(0,0,0): lathe([(.01,-.55),(.5,.0),(.5,.08),(.32,.28),(.01,.28)],mat(c,rough=.03,coat=1,trans=.35,emit=.12),p,rot,s,seg=8,smooth=False).data.shade_flat()
    for p,s,c in(((-.75,.55,1.95),.55,"#e23a5a"),((.65,.5,1.95),.5,"#2fae9a"),((.05,.3,2.05),.6,"#3f7fe0"),((-1.8,-1.2,.35),.6,"#2fae9a"),((1.85,-1.3,.35),.55,"#e23a5a"),((.9,-1.7,.28),.42,"#a65ae0")): gem(p,s,c,(R.uniform(-15,15),R.uniform(-15,15),0))
    pl=mat("#fff6ee",rough=.12,coat=1,sss=.4); [ball((-.6+1.5*math.sin(i*.12)*.9-.4*math.cos(i*.3),.0-.35-.04*i+.2*0,1.62-.13*max(0,i-6)+.04*math.sin(i)),.075,pl,seg=16) if i<17 else 0 for i in range(17)]
    with made() as s: 
        for i in range(13): a=math.radians(25+130*i/12); tube([(0,0,0),(math.cos(a)*.6,-.12,math.sin(a)*.6),(math.cos(a)*1.05,0,math.sin(a)*1.05)],[.05,.12,.11],mat(["#ffd6c4","#ffb8a8"][i%2],rough=.25,coat=.8),res=4)
        ball((0,-.22,.3),.2,pl)
    s.place((-.75,-1.55,.12),(-32,0,12),.8); p=mat("#fff7d6",emit=5); [ [tube([(x-l,y,z),(x,y,z),(x+l,y,z)],[.003,.03,.003],p,res=2),tube([(x,y,z-l),(x,y,z),(x,y,z+l)],[.003,.03,.003],p,res=2)] for x,y,z,l in((-1.2,-.4,2.6,.3),(1.3,-.3,2.4,.25),(.2,-.5,2.9,.35),(-1.9,-.6,4.4,.2),(1.9,-.4,4.9,.22),(.6,0,5.5,.2),(-.8,0,5.2,.16))]
def beast(c,mane,horn,belly="#ffe9b8",wings=None,scales=True,hoof=None,eyec="#fff3c0",fl=.09,tailc=None,smooth_=True,mouth=True):
    """Sitting guardian: broad head, curled mane, one or two horns."""
    m=mat(c,rough=.35,coat=.6,sss=.25,vary=.18,vscale=2.2); g=gold(); mm=mat(mane,rough=.4,sss=.25,coat=.3)
    fuse([ball((0,.7,1.35),(1.2,1.1,1.3)),ball((0,.2,2.1),(1.05,.85,.95))]+[ball((d*1.0,.1,.5),(.5,.75,.52)) for d in(-1,1)]+[tube([(d*.6,-.2,2.0),(d*.68,-.6,1.1),(d*.62,-.75,.3)],[.36,.28]) for d in(-1,1)],m,.05,9)
    ball((0,-.42,1.65),(.55,.35,.85),mat(belly,rough=.4,coat=.4)); [tube([(-.45,-.62+.02*i,1.0+.24*i),(0,-.82,.95+.24*i),(.45,-.62+.02*i,1.0+.24*i)],.03,g,res=2) for i in range(6)]
    for d in(-1,1):
        for x,y in((d*.62,-.9),(d*1.05,-.6)): ball((x,y,.2),(.32,.36,.22),m if not hoof else mat(hoof,coat=.6)); [ball((x+(q-1)*.17,y-.3,.13),(.07,.12,.08),g if not hoof else mat(hoof)) for q in range(3)]
    fuse([ball((0,-.05,3.4),(1.25,1.0,1.0)),ball((0,-.7,3.05),(.85,.6,.5)),ball((0,-1.1,3.15),(.5,.3,.28))]+[ball((d*.5,-.75,3.72),(.36,.3,.2)) for d in(-1,1)]+[ball((d*1.3,.1,3.7),(.4,.14,.25),rot=(0,-d*30,0)) for d in(-1,1)],m,.045,7)
    for d in(-1,1):
        ball((d*.5,-.97,3.52),(.24,.15,.25),glaze(eyec,emit=.3)); ball((d*.47,-1.1,3.52),(.11,.06,.16),glaze(EYE)); ball((d*.42,-1.15,3.6),.04,mat("#fff",emit=3)); tube([(d*.95,-.7,3.85),(d*.5,-1.02,3.92),(d*.15,-1.0,3.7)],[.04,.13,.05],g); ball((d*.17,-1.38,3.22),(.07,.05,.06),mat("#3a1210")); lathe([(.07,0),(.04,-.15),(.004,-.28)],mat("#fffdf0",coat=1),(d*.42,-1.12,2.82)); tube([(d*.4,-1.2,3.05),(d*1.1,-1.35,3.1),(d*1.45,-1.2,2.5),(d*1.85,-1.1,2.7)],[.05,.035,.01],g)
    if mouth: tube([(-.6,-1.02,2.9),(-.25,-1.2,2.76),(0,-1.28,2.84),(.25,-1.2,2.76),(.6,-1.02,2.9)],.03,mat("#4a1510")); 
    for L,(n,r0,y) in enumerate(((15,1.25,.35),(13,1.1,.0))):
        for i in range(n): a=math.radians(-35+250*(i+.5*L)/(n-1)); x,z=math.cos(a)*r0,3.35+math.sin(a)*r0*.95; torus((x,y-.1,z),.19,.09,mm,(90,0,0),seg=20); ball((x,y-.16,z),.1,mm,seg=12)
    [torus((d*(.5+.1*q),-.25,2.55-.28*q),.17,.08,mm,(90,0,0),seg=20) for d in(-1,1) for q in range(3)]
    if horn==1: lathe([(.17,0),(.13,.4),(.06,.8),(.005,1.1)],g,(0,-.45,4.25),(-18,0,0)); [torus((0,-.45-.05*q*0+.06*q,4.4+.18*q),.15-.025*q,.02,g) for q in range(4)]
    if horn==2: [tube([(d*.45,-.2,4.2),(d*.75,.1,4.8),(d*.6,.3,5.35),(d*.85,.4,5.75)],[.13,.1,.07,.015],g) for d in(-1,1)]; [tube([(d*.7,.15,4.85),(d*1.15,.2,5.05),(d*1.3,.2,5.45)],[.08,.05,.012],g) for d in(-1,1)]
    tube([(.7,1.3,.7),(1.7,1.2,.9),(2.0,1.0,1.9),(1.55,.9,2.6)],[.24,.17,.2,.1],m); [tube([(1.65,.95,2.3),(1.55+math.cos(a)*.35,.9,2.75+math.sin(a)*.2),(1.6+math.cos(a)*.65,.85,2.85+math.sin(a)*.65)],[.14,.12,.008],mm) for a in(0,.5,1.0,1.5,2.0,2.6)]
    if wings:
        P=petal(1,.17,mat(wings,rough=.35,coat=.4),.15,.5)
        for d in(-1,1):
            for r_,(L,n) in enumerate(((1.75,8),(1.15,7))):
                for i in range(n): t=i/(n-1); a=math.radians(80-85*t); o=copy(P,(d*(.95+.25*(1-t)),.55-.12*r_,2.3+.35*(1-t)),None,L*(1-.3*t)); o.rotation_mode="QUATERNION"; o.rotation_quaternion=Vector((d*math.cos(a),.15,math.sin(a))).to_track_quat("Y","Z")
        P.hide_render=True
def pixiu():
    sky([(0,"#cfe0ee"),(.5,"#eaf3f8"),(1,"#a5c4e6")],"#f3f8fb",.85); day(1050); view(dof=.45); ground(mat("#dfe9f2",rough=.6),0); beast("#5fb3a0","#f2b83a",1,wings="#ffd98a")
    for i in range(80): a=R.uniform(0,6.28); r=R.uniform(1.5,2.9); coin((math.cos(a)*r,-.4+math.sin(a)*r*.7,.08+R.uniform(0,.22)),R.uniform(.24,.34),(R.uniform(-20,20),R.uniform(-20,20),R.uniform(0,90)))
    ing=gold("#ffcf4a"); 
    for x,y,s in((-1.6,-1.75,.42),(1.65,-1.8,.4),(0,-2.0,.36)): fuse([ball((x,y,.25),(s*1.3,s*.8,s*.6)),ball((x-s,y,.5),(s*.5,s*.6,s*.4)),ball((x+s,y,.5),(s*.5,s*.6,s*.4)),ball((x,y,.5),(s*.7,s*.6,s*.55))],ing,.035,6)
    [coin(p,.28,(R.uniform(50,110),R.uniform(-40,40),R.uniform(-40,40))) for p in((-2.1,-.9,5.3),(2.1,-1.0,5.0),(-2.2,-1.2,3.7),(1.2,-.8,6.1),(-.9,-.8,6.0),(2.25,-1.2,3.6))]; sprinkle(ball((0,0,0),1,mat("#fff3b0",emit=3),seg=8),30,(-2.6,2.6),(-2,3),(.5,6.4),(.02,.05))
def moonrabbit():
    sky([(0,"#d6def6"),(.5,"#e6ebfb"),(1,"#8f9fe0")],"#f0f3fe",.8); day(850,warm="#fffaf0"); view(dof=.45); ball((0,9,4.1),2.75,mat("#fff6d6",emit=.75,color2="#f6e6b4",vscale=.5)); ground(mat("#e9eefb",rough=.9,sss=.3,bump=.3,bscale=3),0,.12); [torus((x,y,.06),r,.07,mat("#dfe6f8"),seg=32).__setattr__("scale",(1,.7,.7)) for x,y,r in((-2.0,-1.3,.45),(1.9,-1.6,.35),(2.4,1.5,.5),(-2.4,1.2,.4))]
    j="#dff3ea"; critter(j,"#f6fffb","long","#ffc9d0",(.36,.28,.3),"#f6fffb",nose="#ff9dab",tail=False,eye=.18,smooth_=True,arms=False)
    m=mat(j,rough=.25,sss=.5,coat=.6); wd=mat("#b98a5a",vary=.2,rough=.5,coat=.2)
    lathe([(.35,0),(.62,.08),(.45,.3),(.72,.75),(.78,1.05),(.66,1.05),(.55,.75),(.01,.6)],mat("#8fb8d8",rough=.3,coat=.6),(0,-1.35,0)); ball((0,-1.35,.92),(.6,.6,.12),mat("#a8d08a",rough=.9)); tube([(.12,-1.35,.85),(.55,-1.25,2.75)],[.17,.1],wd,smooth=False); ball((.55,-1.25,2.78),.14,wd)
    [tube([(d*.6,-.25,2.05),(d*.75,-.85,1.9),(.32+d*.12,-1.2,1.75+.25*(d>0))],[.27,.22,.2],m) for d in(-1,1)]; torus((0,.0,2.42),.92,.07,mat("#d8322a")); ball((0,-1.0,2.3),.15,gold()); flower((.62,-.75,4.25),.3,mat("#ffc857",sss=.3),mat("#ff9a1f"),6,(60,0,15),20)
    br=[]; branch((-3.2,1.0,6.4),(1,0,-.35),2.8,.1,mat("#7a5943"),3,br,.28); R.shuffle(br); [flower((p.x,p.y-.05,p.z),R.uniform(.14,.2),mat("#ffc857",sss=.3),mat("#ff9a1f"),4,(R.uniform(50,90),0,R.uniform(0,90))) for p in br[:55]]; [cloud(x,y,z,s,None,i) for i,(x,y,z,s) in enumerate(((-2.2,3,1.4,1.0),(2.3,3.5,1.9,1.1)))]; sprinkle(ball((0,0,0),1,mat("#fffbe0",emit=3),seg=8),40,(-2.8,2.8),(2,7),(1,6.6),(.02,.045)); petals(18,"#ffc857")
def xuanwu():
    sky([(0,"#0d2230"),(.5,"#123a4a"),(1,"#0a1428")],"#5a9aa8",.35); night(750,"#c0f0ff",1200,"#7fffd8"); view(dof=.5,pitch=10,cz=2.7); kit.water(color="#0f3a48",waves=.18,z=.0); stars(60,"#d6fff2")
    sh=mat("#1f5a56",rough=.25,coat=.9,vary=.3); g=gold("#d9b04a"); sk=mat("#4f8f7a",rough=.4,coat=.5,vary=.25,vscale=5)
    lathe([(1.75,0),(1.85,.12),(1.6,.75),(1.05,1.35),(.45,1.62),(.01,1.68)],sh,(.1,1.0,.75)).scale=(1.08,1.0,1); torus((.1,1.0,.82),1.85,.12,g).scale=(1.08,1,1)
    def hexa(a,e,s): 
        n=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e))); p=(.1+n.x*1.72*1.02,1.0+n.y*1.62,.85+n.z*1.6); o=slab([(math.cos(i*1.0472)*s,math.sin(i*1.0472)*s) for i in range(6)],.12,mat("#2f8a76",rough=.2,coat=1,emit=.1),bevel=.045); o.location=p; o.rotation_mode="QUATERNION"; o.rotation_quaternion=n.to_track_quat("-Y","Z"); t=torus((0,0,0),s*.98,.025,g,seg=6); t.location=tuple(Vector(p)+n*.05); t.rotation_mode="QUATERNION"; t.rotation_quaternion=n.to_track_quat("Z","Y")
    hexa(-1.57,1.35,.48); [hexa(-1.57+a,.82,.46) for a in(-1.9,-.95,0,.95,1.9)]; [hexa(-1.57+a,.3,.44) for a in(-1.35,-.68,0,.68,1.35)]
    fuse([tube([(-.3,-.4,1.0),(-.5,-1.2,1.2),(-.55,-1.45,1.75)],[.5,.42]),ball((-.55,-1.6,2.05),(.55,.62,.48)),ball((-.55,-2.0,1.92),(.4,.32,.3))],sk,.045,7); 
    for d in(-1,1): ball((-.55+d*.36,-1.95,2.25),(.14,.12,.16),glaze("#fff3b0",emit=.5)); ball((-.55+d*.38,-2.06,2.25),(.07,.05,.11),glaze(EYE)); ball((-.55+d*.1,-2.3,2.0),.03,mat("#123")) ; tube([(-.55+d*.15,-1.5,2.5),(-.55+d*.3,-1.2,2.9),(-.55+d*.25,-.95,3.2)],[.09,.07,.01],g)
    [fuse([tube([(d*1.3,y,.8),(d*1.75,y-.25,.4),(d*1.85,y-.45,.05)],[.42,.32])],sk,.05,5) for d in(-1,1) for y in(.0,1.6)]; [lathe([(.09,0),(.005,.25)],g,(d*1.85+(q-1)*.17,-.75,.08),(95,0,0)) for d in(-1,1) for q in range(3)]
    s2=mat("#2a3f7a",rough=.22,coat=1,vary=.35,vscale=5); be=mat("#ffd98a",metal=.4,rough=.3); pts=[(2.5,.2,.5),(1.5,-.95,1.0),(-.3,-.55,1.75),(-1.8,.4,1.55),(-1.6,2.0,1.8),(.3,2.6,2.1),(1.9,1.8,2.2),(1.75,.2,2.5),(.7,.1,3.1),(.5,.4,4.0),(1.2,.2,4.75),(1.25,-.35,5.05)]; sp=spline(pts,10); tube(sp,[.06,.24,.27,.27,.27,.26,.25,.22,.2],s2); [torus(tuple(sp[i]),.26 if i<90 else .22,.02,be,seg=16).__setattr__("rotation_euler",(Vector(sp[i+1])-Vector(sp[i-1])).to_track_quat("Z","X").to_euler()) for i in range(12,108,4)]
    fuse([ball((1.25,-.45,5.1),(.38,.45,.27)),ball((1.25,-.8,5.03),(.25,.25,.17))],s2,.035,5); [ball((1.25+d*.26,-.7,5.24),(.09,.08,.1),glaze("#ffd23d",emit=.8)) for d in(-1,1)]; [ball((1.25+d*.27,-.77,5.24),(.03,.03,.08),glaze(EYE)) for d in(-1,1)]; tube([(1.25,-1.02,5.0),(1.25,-1.3,4.95),(1.12,-1.5,5.02)],[.03,.025,.006],mat("#ff4a4a",emit=.5)); tube([(1.25,-1.28,4.95),(1.38,-1.5,5.0)],[.025,.006],mat("#ff4a4a",emit=.5),smooth=False)
    [cloud(x,y,z,s,mat("#6fb8b8",rough=1,sss=.5),i) for i,(x,y,z,s) in enumerate(((-2.1,2.5,4.7,1.0),(2.3,3,3.7,.9),(-2.3,-1.4,.05,.8),(2.3,-1.5,.0,.9)))]; motes(44,"#9ffff0",9)
def baihu():
    sky([(0,"#1b2440"),(.5,"#34406e"),(1,"#0e1430")],"#8f9fd8",.35); night(900,"#e6ecff",1300,"#ffb87a"); view(dof=.5); ground(mat("#b9c6ea",rough=.9,sss=.4),0,.15); ball((-1.2,24,8.0),2.1,mat("#fff6dc",emit=1.7)); stars(70); [peak(x,y,h,w,mat(c,rough=1),x+4,1.2,.4,z=-.3,snow=(mat("#aebce8",rough=1),.55)) for x,y,h,w,c in((-4,15,5.4,5,"#2c3866"),(4,17,6.6,6,"#27325c"))]
    c="#f7f8ff"; critter(c,"#ffffff","round","#ffc9c9",(.44,.32,.34),"#ffffff",nose="#e87f8a",tail=True,n=1.2,eye=.0001,fl=.11)
    for d in(-1,1):
        ball((d*.52,-1.08,3.5),(.2,.12,.19),glaze("#7fd0ff",emit=.9)); ball((d*.5,-1.18,3.5),(.08,.05,.13),glaze(EYE)); ball((d*.46,-1.22,3.57),.035,mat("#fff",emit=4)); tube([(d*.85,-.98,3.78),(d*.5,-1.1,3.76),(d*.22,-1.12,3.62)],[.02,.06,.03],mat("#23263f"))
        def st(p,r): t=tube(p,r,None,res=3); fur(t,"#262a4a",.06,800,12)
        for z,l in((3.6,.5),(3.2,.55),(2.85,.42)): st([(d*1.42,-.2,z),(d*(1.36-l*.4),-.68,z-.03),(d*(1.25-l*.9),-.95,z)],[.02,.08,.02])
        for z in(2.1,1.6): st([(d*1.1,.3,z),(d*.98,-.35,z-.05),(d*.75,-.55,z)],[.02,.08,.02])
        for z in(1.2,.8): st([(d*.86,-.6,z),(d*.6,-.98,z-.02),(d*.35,-.9,z)],[.02,.06,.02])
        ribbon([(d*.9,.4,2.6),(d*1.8,.3,3.4),(d*1.5,.4,4.6),(d*2.3,.3,5.4),(d*1.9,.4,6.3)],"#8fc8ff",.12,.9)
    for z,l in((4.4,.34),(4.17,.28),(3.95,.2)): t=tube([(-l,-.75-(4.42-z)*.6,z+.02),(0,-.83-(4.42-z)*.65,z-.02),(l,-.75-(4.42-z)*.6,z+.02)],[.03,.07,.03],None,res=3); fur(t,"#262a4a",.05,700,12)
    [cloud(x,y,z,s,mat("#8fa0dc",rough=1,sss=.5),i) for i,(x,y,z,s) in enumerate(((-2.0,-1.0,.1,1.0),(2.0,-1.1,.05,1.1),(-2.4,2,2.4,.9),(2.5,2,2.0,.9)))]; sprinkle(ball((0,0,0),1,mat("#fff",emit=2),seg=8),70,(-3,3),(-3,5),(0,6.6),(.015,.045))
def change():
    sky([(0,"#2b2a6a"),(.5,"#4a479c"),(1,"#10163f")],"#a8a8ee",.4); night(900,"#e9ebff",1100,"#ffd9a0"); face_light(380); view(dof=.5); stars(110); ball((0,14,4.35),3.0,mat("#fff0c4",emit=1.5,color2="#f0cf8a",vscale=.5)); 
    person((.05,0,.95),1.12,"#f3f0ff","#ffd98a",style="lady",female=True,arms=((-1.3,2.5),(1.05,1.45,-.7)),belt="#ffc84a",sleeve="#c9d4ff",emit=.12)
    ribbon([(-1.45,-.4,3.75),(-2.4,-.1,4.5),(-1.6,.5,5.6),(.3,.6,5.6),(1.7,.4,6.1),(2.7,.2,5.2)],"#ffd0e6",.17,.4); ribbon([(-1.45,-.4,3.75),(-2.3,-.6,2.7),(-1.7,-.8,1.6),(-2.5,-.8,.7)],"#ffd0e6",.16,.4); ribbon([(1.2,-.6,2.5),(2.2,-.5,3.2),(1.9,-.6,1.9),(2.7,-.6,1.2)],"#bfe6ff",.14,.4)
    with made() as q: critter("#ffffff","#fff","long","#ffb9c4",(.36,.28,.3),"#fff",nose="#ff8c9d",tail=False,eye=.18,smooth_=True)
    q.place((1.12,-.95,2.05),(0,0,-10),.2); cm=mat("#b3aef0",rough=1,sss=.5); [cloud(x,y,z,s,cm,i) for i,(x,y,z,s) in enumerate(((0,.1,.45,1.7),(-1.9,-.8,.1,1.25),(1.9,-.9,.05,1.3),(-2.5,2,2.6,.9),(2.6,2.4,3.4,.9)))]
    with made() as p_: hall(2.6,1.6,1.1,mat("#e8c98a",emit=.2),mat("#5f6fc8",rough=.4,emit=.1),mat("#ffd36a",emit=.2),mat("#c8503a"),door=mat("#ffd98a",emit=.8),rh=.7,cols=3)
    p_.place((-1.95,7,4.3),(0,0,14),.62); cloud(-1.9,6.6,4.15,1.1,cm,8); petals(40,"#ffd0e6"); motes(36,"#ffe9b0",10)
def qilin():
    sky([(0,"#fff0c6"),(.5,"#ffe09a"),(1,"#f2b352")],"#ffeac0",.88); lamp((-6,-8,10),1150,"#fff3da",3); lamp((6,8,8),1200,"#ffd08a",4); view(dof=.5); ground(mat("#f3d58a",rough=.8,vary=.1),0,.08); beast("#2fa58c","#ff7a2e",2,belly="#ffe9a8",hoof="#7a3b18")
    fl=mat("#ffb02e",emit=.7,rough=.4); fl2=mat("#ff6a2a",emit=.6,rough=.4)
    for d in(-1,1):
        for i in range(7): z=.6+.5*i; x=1.25+.35*math.sin(i*1.3); tube([(d*x,.7,z),(d*(x+.55),.6,z+.25),(d*(x+.5),.55,z+.65),(d*(x+.85),.5,z+1.0)],[.2,.17,.1,.005],[fl,fl2][i%2])
    [cloud(x,y,z,s,mat("#fff6df",rough=.95,sss=.5),i) for i,(x,y,z,s) in enumerate(((-1.9,-1.2,.0,1.1),(1.9,-1.3,-.05,1.15),(0,-1.9,-.25,1.0),(-2.1,3,5.7,.9),(2.2,3.2,5.4,.85)))]; [torus((0,7,3.4),r,.05,mat("#fff3c4",emit=1.0),(90,0,0),seg=80) for r in(2.6,3.0)]; motes(50,"#fff0a8",5)
def phoenix():
    sky([(0,"#fff0c2"),(.5,"#ffe09a"),(1,"#f3b758")],"#ffeccb",.88); lamp((-6,-8,10),1200,"#fff3dc",3); lamp((6,8,8),1200,"#ffd08a",4); view(dof=.5); g=gold("#ffc44d",rough=.3); ball((0,26,6.0),3.3,mat("#fffbe2",emit=1.3))
    C=[mat("#d92a1c",rough=.35,coat=.4,sss=.2),mat("#ff7a1f",rough=.35,coat=.4,sss=.2),mat("#ffc02e",rough=.3,coat=.4,metal=.3),mat("#1f9a94",rough=.25,coat=.8,metal=.3)]
    fuse([ball((.05,0,2.75),(.62,.6,.85),rot=(0,16,0)),ball((.12,.05,2.2),(.48,.5,.55)),tube([(-.05,-.05,3.2),(-.3,-.15,3.85),(-.2,-.25,4.45),(.05,-.35,4.75)],[.52,.36,.27,.25]),ball((.1,-.38,4.85),(.32,.3,.3))],C[0],.04,9)
    ft=[petal(1,.42,c,.2,.7) for c in C]
    def put(p,base,d,l,w=1,up="Z"): o=copy(p,base,None,(l*w,l,l)); o.rotation_mode="QUATERNION"; o.rotation_quaternion=Vector(d).to_track_quat("Y",up); return o
    for i in range(120): # breast and neck, small overlapping feathers
        t=R.random(); z=2.1+2.3*t; a=R.uniform(-2.6,-.5); cx=.1-.4*max(0,t-.25)*1.1+(.3*max(0,t-.75)); rr=.62*(1-t)**.55+.27; put(ft[[0,1,1,2][min(3,int((1-t)*3+R.random()))]],(cx+math.cos(a)*rr,-.05-.3*t+math.sin(a)*rr*.95,z),(math.cos(a)*.35,math.sin(a)*.35,-1),.3,.8,"-Y" if False else "Z")
    lathe([(.11,0),(.08,.18),(.005,.44)],g,(.38,-.42,4.85),(0,102,0)); [ball((.16+(0 if d<0 else .0),-.38+d*.27,4.93),.06,glaze(EYE)) for d in(-1,)]; ball((.14,-.73+.06,4.96),.02,mat("#fff",emit=3)); 
    for k in range(5): a=math.radians(60+22*k); e=(.05+math.cos(a)*.95,-.35,5.0+math.sin(a)*.95); tube([(.08,-.36,5.05),(.05+math.cos(a)*.5,-.38,5.05+math.sin(a)*.6),e],[.035,.02],g,res=2); put(ft[1+k%2],(.05+math.cos(a)*.7,-.37,5.0+math.sin(a)*.72),(math.cos(a),0,math.sin(a)),.36,.7); ball(e,.075,C[3],seg=14)
    for s in(-1,1):
        for row,(L,n,c,y,z0) in enumerate(((2.55,11,0,.5,3.05),(1.85,10,1,.3,3.1),(1.25,9,2,.12,3.12),(.75,7,3,-.05,3.1))):
            for i in range(n): t=i/(n-1); a=math.radians(82-112*t); l=L*(1-.32*t); put(ft[c],(s*(.35+.75*(1-t)*.55),y-.02*i,z0+.42*(1-t)),(s*math.cos(a),.1,math.sin(a)),l,.42 if row==0 else .5)
    for k in range(7):
        x=(k-3)*.34; pts=[(.15,.15,2.05),(.2+x*.7,.35,1.35),(x*1.75,.2,.7),(x*2.3+.25*(1 if x>0 else -1 if x<0 else 0),-.3,-.1+.3*abs(x))]; sp=spline(pts,9); tube(pts,[.05,.03],g,res=2)
        for i in range(4,len(sp)-1):
            for s in(-1,1): put(ft[(0,1,0)[k%3]],sp[i],(Vector(sp[i+1])-Vector(sp[i])).normalized()+Vector((s*.6,-.05,.05)),.34+.3*i/len(sp),.42)
        e=sp[-1]; o=Vector((e[0],e[1]-.06,e[2])); d=(Vector(sp[-1])-Vector(sp[-4])); put(ft[2],tuple(o-d.normalized()*.35),d,.95,.75); ball(tuple(o+d.normalized()*.08+Vector((0,-.1,0))),(.23,.07,.27),C[3]); ball(tuple(o+d.normalized()*.08+Vector((0,-.16,0))),(.13,.06,.15),mat("#5a1a6a",coat=1,rough=.15)); ball(tuple(o+d.normalized()*.08+Vector((-.03,-.22,.05))),.035,mat("#fff",emit=1.5),seg=10)
    for p in ft: p.hide_render=True
    cm=mat("#fff6e2",rough=.95,sss=.5); [cloud(x,y,z,s,cm,i) for i,(x,y,z,s) in enumerate(((-2.1,2.4,5.7,.8),(2.2,3,1.4,.9),(-2.4,3,1.6,.9),(2.1,3,5.9,.7)))]; motes(46,"#fff0a8",5)
def wukong():
    sky([(0,"#fff0c4"),(.5,"#ffdf98"),(1,"#f0a84a")],"#ffeac4",.88); lamp((-6,-8,10),1150,"#fff3da",3); lamp((6,8,8),1300,"#ffcf88",4); view(dof=.5); g=gold(); r=mat("#d8322a",rough=.45,coat=.4); ball((0,26,5.9),3.2,mat("#fffbe0",emit=1.3)); F="#a8602c"; [peak(x,y,h,w,mat(c,rough=1),x+2,1.1,.35,z=-1) for x,y,h,w,c in((-4.5,20,5,6,"#e8b565"),(4.5,22,6,7,"#e0a855"))]; mist(13,1.4,4,"#fff0c8",.8); ground(mat("#fbe6b4",emit=.85,rough=1),-1)
    for d in(-1,1): t=fuse([tube([(d*.35,0,1.9),(d*.6,-.25,1.45),(d*.55,-.3,1.0)],[.36,.3])],None); t.data.materials.append(mat("#f2a53a",rough=.7)); torus((d*.56,-.3,1.12),.27,.06,g)
    lathe([(.85,0),(.8,.25),(.6,.7),(.62,1.2),(.45,1.5),(.25,1.6)],mat("#f2a53a",rough=.6),(0,0,1.75),flutes=9,fdepth=.05); fuse([ball((0,-.03,2.75),(.68,.52,.55))],gold("#e8a52e",rough=.35),.04,2); [box(((i-2)*.24,-.52+.05*abs(i-2),2.45+q*.2),(.21,.07,.18),gold("#ffcf5a"),bevel=.03) for i in range(5) for q in range(4)]; lathe([(.66,2.05),(.7,2.15),(.66,2.28)],r); [slab([(-.3,0),(.3,0),(.38,-.75),(0,-.95),(-.38,-.75)],.05,r,(x,-.62+.1*abs(x),2.15),(8,0,0),bevel=.015) for x in(-.45,.0,.45)]
    ribbon([(.5,.2,3.0),(1.6,.5,3.4),(2.0,.7,2.4),(2.8,.6,2.6)],"#e2382c",.22,.15); ribbon([(-.5,.2,3.0),(-1.4,.6,3.3),(-2.1,.7,2.3),(-2.8,.6,2.7)],"#e2382c",.22,.15)
    a1=fuse([tube([(-.55,-.05,2.95),(-1.15,-.35,2.7),(-1.3,-.7,3.35)],[.22,.18])],None); fur(a1,F,.06,1400,11); a2=fuse([tube([(.55,-.05,2.95),(1.05,-.4,2.55),(.95,-.85,2.75)],[.22,.18])],None); fur(a2,F,.06,1400,11); [ball(p,.2,mat("#e8b48a",sss=.4)) for p in((-1.32,-.76,3.5),(.95,-.95,2.82))]
    tube([(-2.35,-1.0,4.35),(2.45,-1.0,1.85)],.09,r,smooth=False); 
    for s in(0,1): p=Vector((-2.35,-1,4.35)) if not s else Vector((2.45,-1,1.85)); q=Vector((2.45,-1,1.85))-Vector((-2.35,-1,4.35)); q=q.normalized()*(1 if not s else -1); tube([tuple(p-q*.05),tuple(p+q*.75)],.115,g,smooth=False); ball(tuple(p),.14,g)
    h=fuse([ball((0,-.05,4.0),(.85,.75,.8)),ball((-.85,.05,4.0),(.26,.12,.3)),ball((.85,.05,4.0),(.26,.12,.3))]+[lathe([(.2,0),(.1,.18),(.01,.3)],None,(d*.55,.05,4.55),(0,d*30,0)) for d in(-1,1)],None); fur(h,F,.1,5000,12); 
    for d in(-1,1): f=ball((d*.27,-.56,4.08),(.33,.24,.34)); fur(f,"#ffdcb8",.035,900,9); ball((d*.29,-.79,4.12),(.13,.08,.15),glaze("#ffd23d",emit=.35)); ball((d*.27,-.86,4.12),(.06,.04,.09),glaze(EYE)); ball((d*.24,-.9,4.17),.022,mat("#fff",emit=3)); tube([(d*.52,-.66,4.36),(d*.28,-.8,4.38),(d*.08,-.8,4.26)],[.02,.045,.015],mat("#5b2a12"))
    f=ball((0,-.62,3.68),(.38,.3,.26)); fur(f,"#ffdcb8",.035,900,9); ball((0,-.9,3.8),(.1,.06,.07),mat("#c0705a")); tube([(-.2,-.88,3.62),(0,-.93,3.55),(.24,-.87,3.66)],.02,mat("#7a2a1a")); torus((0,-.05,4.42),.76,.07,g,(-12,0,0)); ball((0,-.82,4.3+.02),(.11,.06,.12),mat("#ff5a3a",coat=1,rough=.1)); 
    for d in(-1,1): tube([(d*.3,-.2,4.7),(d*.6,.1,5.6),(d*1.5,.2,6.3),(d*2.4,.1,5.7)],[.05,.045,.01],mat("#c9502e",coat=.5)); [tube([(p[0],p[1],p[2]),(p[0]+d*.05,p[1],p[2]-.2)],[.03,.003],mat("#ffcf5a"),smooth=False,res=2) for p in spline([(d*.6,.1,5.6),(d*1.5,.2,6.3),(d*2.4,.1,5.7)],10)]
    t=fuse([tube([(.4,.6,2.0),(1.3,1.0,1.7),(1.9,.9,2.6),(1.6,.8,3.5),(1.9,.7,3.9)],[.12,.1])],None); fur(t,F,.06,1500,10); cm=mat("#fff4da",rough=.9,sss=.5,coat=.1); [cloud(x,y,z,s,cm,i) for i,(x,y,z,s) in enumerate(((0,-.9,.75,1.5),(-1.5,-.6,.15,1.15),(1.5,-.7,.1,1.2),(-2.1,3,5.2,.0001),(0,-1.4,-.2,1.3)))]; [torus((x,-1.2-.1*abs(x),.42+.1*(i%2)),.24,.07,mat("#ffdf9a",rough=.6),(90,0,0)) for i,x in enumerate((-1.7,-.7,.4,1.4))]; motes(44,"#fff0a8",5); peach((-2.0,-1.5,.75),.42)
from zodiac import peach
