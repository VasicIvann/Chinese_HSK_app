from kit import *
from kit import _obj
from food import bowl,dish,steam
from nature import umbrella as para
FAM="arts"; ORDER="brush ink paper umbrella fan papercut seal silk kungfu porcelain opera guqin".split()
def desk(c="#e8cfa4",s=((0,"#f3e2c2"),(.5,"#fbf2dc"),(1,"#ecd6ac")),pitch=24,cz=1.8,h=6.4): sky(list(s),"#fff5e4",.9); day(1000); view(dof=.45,pitch=pitch,cz=cz,height=h); ground(mat(c,rough=.65,vary=.1,vscale=.6),0)
def onebrush(loc,rot,s=1,c="#c9a35c",ink="#17120f",g="#7a2f1f"):
    with made() as q:
        tube([(0,0,1.0),(0,0,4.6)],.13,glaze(c,vary=.15),smooth=False); [torus((0,0,z),.135,.02,mat("#8a6a34")) for z in(1.9,3.1)]; cyl((0,0,1.0),.17,.35,glaze(g)); cyl((0,0,4.6),.15,.25,glaze(g)); torus((0,0,4.85),.11,.025,mat("#d8322a"),(90,0,0))
        lathe([(.17,.85),(.27,.55),(.24,.25),(.11,-.08),(.01,-.35)],mat("#f6ead2",rough=.8,sss=.2)); lathe([(.262,.34),(.235,.15),(.115,-.09),(.012,-.37)],mat(ink,rough=.3))
    return q.place(loc,rot,s)
def brush():
    desk(); p=mat("#fffdf6",rough=.8); box((0,.6,.02),(4.4,5.4,.03),p,(0,0,-4),bevel=.01); 
    k=mat("#1c1714",rough=.45)
    pts=[(-1.5,1.9),(-.9,2.4),(-.1,2.1),(.6,1.4),(.3,.5),(-.6,.1),(-1.1,-.5),(-.4,-1.0),(.5,-.8)]; o=tube([(x,y,.05) for x,y in pts],[.05,.2,.34,.28,.2,.26,.3,.2,.07],k); o.scale=(1,1,.12); o.location=(0,0,.035)
    for i in range(16): ball((R.uniform(-1.8,1.8),R.uniform(-1.4,2.6),.045),(R.uniform(.02,.08),)*2+(.01,),k,seg=12)
    onebrush((.62,-.85,.42),(-24,20,0),1.2); onebrush((1.95,2.4,.5),(8,9,0),.8,"#3f7f6b"); onebrush((2.25,2.6,.5),(4,-6,0),.8,"#b0452f")
    lathe([(.6,0),(.75,.3),(.62,1.2),(.7,1.45),(.62,1.45),(.55,1.2)],glaze("#f4fbf7",vary=.05),(2.1,2.5,0)); torus((2.1,2.5,1.45),.66,.03,glaze("#4f9d84"))
    box((-1.9,-1.9,.12),(1.2,.9,.24),mat("#3b3a3f",rough=.5),(0,0,12),bevel=.08); cyl((-1.9,-1.9,.235),.33,.03,mat("#0c0a0a",rough=.05),bevel=0); box((1.75,-1.95,.18),(.4,.4,.36),glaze("#c22f20"),(0,0,20),bevel=.05)
def ink():
    desk("#cfd5d8",((0,"#dfe4e6"),(.5,"#f3f5f5"),(1,"#c3ccd1"))); m=mat("#4a484f",rough=.5,vary=.2,bump=.15,bscale=20)
    lathe([(.01,0),(2.05,0),(2.15,.12),(2.1,.5),(1.9,.55),(1.75,.35),(.01,.3)],m,(0,.4,0)); cyl((0,.4,.38),1.74,.02,mat("#0b0a0d",rough=.02,coat=1),bevel=0)
    for r in(.35,.65,1.0): torus((.25,.1,.4),r,.012,mat("#4a4a55",rough=.05,coat=1))
    with made() as g: box((0,0,1.3),(.75,.34,2.6),mat("#1f1a1d",rough=.25,coat=.5),bevel=.06); text("墨",(0,-.18,1.9),.6,gold(),depth=.02); box((0,-.17,1.05),(.5,.02,.8),gold(),bevel=.005); box((0,-.182,1.05),(.44,.02,.74),mat("#1f1a1d",rough=.25)); [tube([(-.18+.12*i,-.2,.75),(-.12+.1*i,-.2,1.05),(-.2+.14*i,-.2,1.35)],.018,gold(),res=2) for i in range(4)]
    g.place((.35,.35,.5),(-10,14,-8),1.25)
    k=mat("#1a1720",rough=1,alpha=.5); 
    for i,(x,y,z,s) in enumerate(((-1.7,3.5,3.6,1.1),(1.4,4.2,4.9,1.2),(-.4,4.6,5.7,.9),(1.9,3.2,2.9,.8))): 
        o=cloud(x,y,z,s,mat(["#6d6a75","#8e8c96","#a9a8b0","#7d7b86"][i],rough=1,sss=.3),i); 
    for _ in range(26): ball((R.uniform(-2.6,2.6),R.uniform(-2.3,-1.4),.02),(R.uniform(.03,.13),)*2+(.015,),mat("#17141a",rough=.1),seg=16)
    peak(-1.9,9,3.4,2.8,mat("#9ba4ab",rough=1),4,z=-.3); peak(2.0,10,4.2,3,mat("#b6bec4",rough=1),6,z=-.3); lathe([(.35,0),(.5,.25),(.45,.55),(.2,.7),(.1,.68)],glaze("#6fa9a0"),(-1.9,-1.55,0)); tube([(-1.5,-1.6,.45),(-1.2,-1.7,.72)],[.09,.05],glaze("#6fa9a0"))
def paper():
    desk("#e6c79a",((0,"#f5e4c6"),(.5,"#fdf5e3"),(1,"#eed9b4")),30,1.3,6.6)
    p=[mat(c,rough=.85,sss=.2) for c in("#fffdf5","#fbf3e2","#fff8ea")]
    for i in range(16): box((0,.9,.03+i*.045),(3.6,2.8,.03),p[i%3],(0,0,R.uniform(-5,5)),bevel=.005)
    for x,y,z,r,c in((-1.5,-1.35,.32,8,"#fffaf0"),(1.35,-1.55,.28,-14,"#fff3dc"),(1.2,-.95,.3,-6,"#f3dcc0")): 
        cyl((x,y,z),z,2.3,mat(c,rough=.8),(0,90,r),bevel=.01); torus((x,y,z),z*1.02,.035,mat("#d8322a"),(0,90,r)); 
    def crane(x,y,z,s,c,rot):
        m=mat(c,rough=.7,sss=.2); T=lambda v,f:(lambda me:(me.from_pydata(v,[],f),me.update(),_obj(me,m,smooth=False)))(bpy.data.meshes.new("c"))
        with made() as g:
            T([(0,-.35,0),(0,.35,0),(0,0,.3),(0,0,-.28)],[(0,2,1),(0,1,3)]); 
            for d in(-1,1): T([(0,-.4,.02),(0,.4,.02),(d*1.35,.12,.72),(d*.16,0,-.25)],[(0,1,2),(0,2,3),(1,3,2)]); T([(d*.13,-.2,.02),(0,-1.2,.85),(0,-.3,-.25)],[(0,1,2)]); T([(d*.13,.2,.02),(0,1.25,.75),(0,.3,-.25)],[(0,1,2)])
            T([(-.05,-1.17,.82),(.05,-1.17,.82),(0,-1.6,.6),(0,-1.2,.95)],[(0,1,2),(0,2,3),(1,3,2)])
        g.place((x,y,z),rot,s)
    crane(-.1,.4,1.95,1.45,"#ff8a6b",(0,-6,-28)); crane(-1.7,1.4,4.2,.7,"#8ec5e8",(0,10,30)); crane(1.7,1.8,4.7,.62,"#ffd166",(0,-12,-50)); crane(.3,2.5,5.9,.45,"#fff",(0,8,20))
    for i in range(12): box((R.uniform(-2.6,2.6),R.uniform(1,4),R.uniform(2.6,6.6)),(R.uniform(.2,.34),.004,R.uniform(.25,.4)),p[i%3],(R.uniform(0,360),R.uniform(0,360),R.uniform(0,360)),bevel=0)
def umbrella():
    sky([(0,"#f3d9d0"),(.5,"#fdeee6"),(1,"#c9dff0")],"#fff4ee",.9); day(1000); view(dof=.45,pitch=12,cz=2.7); ground(mat("#e6d3c4",rough=.5,vary=.1),0)
    q=para(0,.4,2.9,1.18,"#ff7f6e",(58,14,12),18,c2="#fff3dc"); M=Matrix.Translation((0,.4,2.9))@Euler(rad(58,14,12)).to_matrix().to_4x4()@Matrix.Scale(1.18,4)
    for i in range(11):
        a=i*.62+.4; r=.65+.55*((i*7)%5)/5; z=.05-.33*(r-.6); f=flower((0,0,0),.3+.1*(i%2),mat(["#fff4f0","#ffd8dd"][i%2],sss=.3),mat("#ffc83d"),5,(0,0,0),12,.45,1,.75); f.matrix_world=M@Matrix.Translation((math.cos(a)*r,math.sin(a)*r,z+.2))@Matrix.Scale(.24+.07*(i%2),4)
    para(-1.75,3.2,4.9,.62,"#7fb7dc",(30,-18,0),14,c2="#fff"); para(1.8,3.6,5.3,.55,"#ffc95e",(36,20,0),14,c2="#fff"); para(1.95,-1.1,.9,.48,"#8fcf9f",(112,20,-40),14,c2="#fff"); petals(40)
def fan():
    sky([(0,"#d8ebe3"),(.5,"#f1f8f1"),(1,"#b7d9d6")],"#f6fbf7",.9); day(1000); view(dof=.45); ground(mat("#c5ddd0",rough=.6,vary=.06),-.55); mist(6,1,3,"#eef7f0",.8)
    N=30; r0,r1=1.35,3.35; v=[];f=[]; cz=.75
    for i in range(N*2+1): a=math.radians(192-204*i/(N*2)); y=(.07 if i%2 else -.07); [v.append((math.cos(a)*r*.82,y+.2,cz+math.sin(a)*r)) for r in(r0,r0+.7,r0+1.35,r1)]
    for i in range(N*2): 
        for k in range(3): b=i*4+k; f.append((b,b+4,b+5,b+1))
    me=bpy.data.meshes.new("f"); me.from_pydata(v,[],f); me.update(); m=mat("#fff7e8",rough=.7,sss=.3,grad=("Z",.4,4.1,"#ffb6a6")); o=_obj(me,m,smooth=False); a=o.modifiers.new("s","SOLIDIFY"); a.thickness=.02
    w=glaze("#9c4f2c",vary=.15)
    for i in range(0,N+1,2): a=math.radians(192-204*i/N); tube([(0,.1,cz-.35),(math.cos(a)*r1*.82*.99,.12,cz+math.sin(a)*r1*.99)],[.05,.02],w,smooth=False)
    for a in(192,-12): a=math.radians(a); tube([(0,-.0,cz-.35),(math.cos(a)*r1*.83,.05,cz+math.sin(a)*r1*1.01)],[.09,.07],w,smooth=False)
    ball((0,-.08,cz-.33),(.13,.09,.13),gold()); br=[]; R.seed(5); branch((-1.75,-.05,1.55),(1,0,.42),2.7,.06,mat("#5d4336"),2,br,.22)
    for p in br: p.y=-.02; flower((p.x,-.08,p.z),R.uniform(.17,.28),mat("#ff6f83",sss=.3),mat("#ffd24a"),5,(88,0,R.uniform(-20,20)),15,.48,1,.75)
    for i in range(20): tube([(.05,-.1,cz-.45),(.25,-.15,cz-.9),(.2+R.uniform(-.12,.12),-.2,cz-1.5)],.014,mat("#d8322a"),res=1)
    ball((.17,-.13,cz-.78),.09,glaze("#2f9a78")); petals(26,"#ff9fae")
def papercut():
    sky([(0,"#e6eefa"),(.5,"#f6f9ff"),(1,"#ccdcf2")],"#fbfcff",1.0); day(1100,rim=200); view(pitch=0,cz=2.8); box((0,1.2,2.8),(9,.1,12),mat("#eaf1fb",rough=.9),bevel=0); r=mat("#e02b22",rough=.75,sss=.1)
    C=(0,.55,3.0); N=12
    def ring(rad_,n,fn): 
        for i in range(n): a=6.283*i/n; fn(rad_*math.sin(a),rad_*math.cos(a),-math.degrees(a))
    P=lambda pts,x,z,rot,s=1,y=0,ho=(): slab(pts,.05,r,(C[0]+x,C[1]+y,C[2]+z),(0,-rot,0),s,.008,True,ho)
    slab([(2.35*math.cos(a*.10472)*(1+.045*(a%5==0)),2.35*math.sin(a*.10472)*(1+.045*(a%5==0))) for a in range(60)],.05,r,C,bevel=.008,holes=[[(2.1*math.cos(a*.10472),2.1*math.sin(a*.10472)) for a in range(60)]])
    ring(2.42,24,lambda x,z,a:P([(-.17,0),(0,.32),(.17,0),(0,-.08)],x,z,a,1.05)); ring(1.62,12,lambda x,z,a:P([(-.22,-.35),(-.3,.05),(0,.48),(.3,.05),(.22,-.35),(0,-.2)],x,z,a,1,0,[[(-.07,-.05),(0,.2),(.07,-.05),(0,-.12)]])); ring(1.85,12,lambda x,z,a:None)
    ring(1.12,12,lambda x,z,a:P([(0,-.17),(-.12,0),(0,.2),(.12,0)],x+0,z,a+15)); slab([(1.02*math.cos(a*.10472),1.02*math.sin(a*.10472)) for a in range(60)],.05,r,C,bevel=.008,holes=[[(.9*math.cos(a*.10472),.9*math.sin(a*.10472)) for a in range(60)]]); ring(.42,6,lambda x,z,a:P([(-.2,-.2),(-.24,.15),(0,.4),(.24,.15),(.2,-.2),(0,-.3)],x,z,a,1,0,[[(-.04,0),(0,.18),(.04,0),(0,-.08)]])); torus(C,.13,.04,r,(90,0,0)); [tube([(C[0]+math.sin(i*.5236)*.88,C[1],C[2]+math.cos(i*.5236)*.88),(C[0]+math.sin(i*.5236)*2.12,C[1],C[2]+math.cos(i*.5236)*2.12)],.022,r,smooth=False) for i in range(12)]
    fl=[(-.3,0),(-.5,.35),(-.2,.75),(-.35,1.1),(0,1.5),(.35,1.1),(.2,.75),(.5,.35),(.3,0),(0,.12)]
    for x,z,a in((-2.5,6.4,135),(2.5,6.4,-135),(-2.5,-.8,45),(2.5,-.8,-45)): slab(fl,.05,r,(x,.6,z),(0,a,0),1.0,.008,True,[[(-.1,.4),(0,.7),(.1,.4),(0,.3)]])
    with made() as g:
        for d in(-1,1): torus((d*.16,0,-.22),.14,.05,glaze("#3b5fae"),(90,0,0)); 
        slab([(-.07,0),(.09,.0),(.05,1.15),(0,1.25)],.04,mat("#dfe6ee",metal=1,rough=.2),(-.12,0,-.1),(0,16,0),bevel=.01); slab([(-.09,0),(.07,.0),(0,1.25),(-.05,1.15)],.04,mat("#dfe6ee",metal=1,rough=.2),(.12,-.05,-.1),(0,-16,0),bevel=.01)
    g.place((1.75,-.2,.15),(0,-35,0),.95)
def seal():
    sky([(0,"#d5e1f0"),(.5,"#eef4fb"),(1,"#bed0e8")],"#f7faff",.9); day(1050); view(dof=.45,pitch=24,cz=1.9,height=6.4); ground(mat("#e2eaf4",rough=.7),0); box((0,.6,.02),(5,6,.03),mat("#fffdf7",rough=.85),(0,0,3),bevel=.01)
    j=mat("#a9d8c4",rough=.12,coat=1,sss=.6,color2="#74b99c",vscale=.9)
    box((-.55,1.0,1.35),(1.75,1.75,2.4),j,(0,0,22),bevel=.12,seg=5); 
    fuse([ball((-.55,1.0,3.0),(.75,.55,.5)),ball((-.95,.55,3.45),(.45,.42,.42)),ball((-1.05,.25,3.3),(.28,.25,.22)),ball((-.05,1.3,3.1),(.4,.4,.5)),tube([(-.05,1.45,3.2),(.25,1.6,3.8),(-.05,1.5,4.0)],[.16,.13,.1]),ball((-.95,.4,2.75),(.18,.22,.2)),ball((-.45,.35,2.75),(.18,.22,.2)),ball((-1.2,.65,3.85),(.12,.1,.14)),ball((-.75,.5,3.87),(.12,.1,.14))]+[ball((-.95+.42*math.cos(a),.75+.12*math.sin(a*2),3.45+.42*math.sin(a)),.17) for a in(0,.8,1.6,2.4,3.14)],j,.04,6)
    for d in(-1,1): ball((-1.07+d*.16-.03,.05,3.45),.045,mat("#1d4a3c"))
    def stamp(x,y,s,t,r):
        q=mat("#d42a1e",rough=.7); box((x,y,.045),(1.5*s,1.5*s,.02),q,(0,0,r),bevel=.005); [text(c,(x+k*.36*math.sin(math.radians(r))*s,y-k*.36*s,.06),.42*s,mat("#fffdf7"),(0,0,r),.006) for k,c in zip((-1,1),t.replace("\n",""))]
    stamp(1.3,-.55,1.0,"印\n章",8); lathe([(.01,0),(.7,.02),(.85,.2),(.82,.42),(.72,.42),(.7,.3),(.01,.28)],glaze("#f7fbff"),(1.7,1.7,0)); cyl((1.7,1.7,.36),.7,.1,mat("#d42a1e",rough=.6,bump=.3),bevel=.03); torus((1.7,1.7,.42),.77,.03,glaze("#2f63bd"))
    box((-1.7,-1.4,.3),(.55,1.5,.55),mat("#e07a5a",rough=.15,coat=1,sss=.4,color2="#c44a35",vscale=1.5),(0,0,-28),bevel=.06); box((-1.33,-2.1,.3),(.5,.04,.5),mat("#d42a1e"),(0,0,-28),bevel=.01)
def silk():
    sky([(0,"#dbe6f8"),(.5,"#f3f6fe"),(1,"#c5d5f3")],"#f6f8ff",.8); lamp((-6,-7,10),1250,"#fff5ea",2.5); lamp((7,-3,6),600,"#ffe0ee",3); view(pitch=0,cz=2.8)
    def band(path,w,c,c2,y,ph,folds=5.2,amp=.26): # a length of silk along `path`, folds running with it
        p=[Vector((a,0,b)) for a,b in path]; q=spline([tuple(k) for k in p],26); v=[];f=[];nv=110;nu=len(q)
        for i,k in enumerate(q):
            a=Vector(q[max(0,i-1)]); b=Vector(q[min(nu-1,i+1)]); d=(b-a).normalized(); n=Vector((-d.z,0,d.x)); u=i/nu; ww=w*(1+.22*math.sin(u*5+ph))
            for j in range(nv+1):
                t=j/nv*2-1; e=math.sin((t+.18*math.sin(u*4.2+ph)+.05*math.sin(u*11+ph))*folds+ph); yy=y-amp*(e*.75+.3*math.sin(t*folds*2.1+u*3+ph)+.35*math.sin(u*6.5+t*1.2+ph)); o=Vector(k)+n*(t*ww+.05*e); v.append((o.x,yy,o.z))
        for i in range(nu-1):
            for j in range(nv): a=i*(nv+1)+j; f.append((a,a+1,a+nv+2,a+nv+1))
        me=bpy.data.meshes.new("s"); me.from_pydata(v,[],f); me.update(); _obj(me,mat(c,rough=.36,metal=.25,sheen=.6,color2=c2,vscale=.35))
    band([(-4,7.2),(-1.5,5.9),(1,6.3),(4,5.2)],1.25,"#a9c9f6","#c9defb",2.0,.4)
    band([(-4,-.9),(-1.6,-.1),(1.2,-.5),(4,.2)],1.35,"#a9c9f6","#c3daf9",1.9,2.0)
    band([(-4,5.0),(-1.6,4.2),(.6,5.0),(4,3.3)],1.05,"#ffc2d0","#ffd9e1",1.2,1.7)
    band([(-4,.9),(-1.2,1.9),(1.3,1.5),(4,1.9)],1.3,"#bfe3d8","#d8f0e8",1.0,3.1)
    band([(-4,3.6),(-1.9,2.5),(.5,3.4),(2.2,2.7),(4,4.2)],.95,"#fff3dc","#ffe6bd",.3,.9)
    g=gold(); [flower((x,y,z),s,mat("#fffaf2",rough=.6,sss=.3),mat("#ffd24a"),5,(70,0,r),16,.5,1,.8) for x,y,z,s,r in((-1.5,-.35,1.3,.3,10),(1.55,-.3,5.1,.27,40),(1.8,-.45,.55,.2,70),(-1.8,.1,5.55,.2,20))]; petals(16,"#fff")
def kungfu():
    sky([(0,"#dbe6f4"),(.5,"#fbeadb"),(1,"#a6c6ec")],"#f8f3f0",.85); day(1050); view(dof=.45,pitch=9,cz=2.75)
    [peak(x,y,h,w,mat(c,rough=1),x,1.1,.3,z=-.5) for x,y,h,w,c in((-4,18,5.6,6,"#b2c6de"),(4,20,6.4,7,"#a0b9d8"),(0,30,8,12,"#c9d7e8"))]; ball((.4,40,7.2),4.2,mat("#ffe6c0",emit=1.05)); mist(12,1.4,3.4,"#fbeee2",.85); ground(mat("#c9c0ae",rough=.8,vary=.12),0)
    for y in range(0,9): box((0,-2+y*1.15,.004),(40,.03,.01),mat("#a89d88"),bevel=0)
    m=mat("#2f63bd",rough=.7,sss=.2); m2=mat("#f7f3e8",rough=.7); s=mat(SKIN,rough=.55,sss=.5); b=mat("#241712"); k=mat("#1d1512",rough=.4,coat=.3)
    X=-.15
    fuse([ball((X,0,2.35),(.62,.48,.72)),ball((X,0,1.75),(.58,.48,.42)),tube([(X,-.1,2.7),(X-.7,-.45,2.95),(X-1.35,-.7,3.35)],[.3,.24,.24]),tube([(X+.1,0,2.7),(X+.75,-.1,2.9),(X+1.4,-.3,3.0)],[.3,.24,.24])],m,.04,6)
    fuse([tube([(X-.1,0,1.7),(X-.75,-.15,1.15),(X-.85,-.1,.3)],[.42,.36,.27]),tube([(X+.2,-.1,1.75),(X+1.1,-.5,1.85),(X+1.95,-.95,2.25)],[.42,.34,.25])],m2,.04,6)
    ball((X-1.5,-.78,3.45),.22,s); ball((X+1.6,-.34,3.03),.22,s); ball((X-.98,-.3,.14),(.2,.36,.16),k); ball((X+2.1,-1.1,2.4),(.2,.24,.34),k)
    torus((X,0,1.98),.6,.09,b).scale=(1,.85,1); [tube([(X+.1,-.5,1.95),(X+.3+q*.25,-.6,1.5),(X+.55+q*.3,-.5,1.05)],[.08,.09],b,flat=1) for q in(0,1)]; tube([(X+.15,-.4,2.9),(X-.05,-.52,2.4),(X-.2,-.52,2.0)],.045,m2)
    hx,hz=X-.02,3.55; ball((hx,-.05,hz),(.62,.58,.6),s); ball((hx-.61,0,hz-.05),(.1,.08,.13),s); ball((hx+.61,0,hz-.05),(.1,.08,.13),s); ball((hx,.12,hz+.18),(.64,.58,.52),k); ball((hx,.1,hz+.75),.2,k); torus((hx,.02,hz+.14),.62,.05,mat("#d8322a"),(8,0,0))
    [ (ball((hx+d*.22,-.58,hz-.02),(.06,.05,.085),glaze(EYE)),ball((hx+d*.22-.02,-.63,hz+.015),.018,mat("#fff",emit=3)),tube([(hx+d*.36,-.52,hz+.17),(hx+d*.12,-.6,hz+.11)],.022,k,smooth=False),ball((hx+d*.36,-.48,hz-.18),(.09,.04,.05),mat("#ff9a8c"))) for d in(-1,1)]; tube([(hx-.07,-.61,hz-.24),(hx+.07,-.61,hz-.24)],.018,mat("#a33"),smooth=False)
    w=mat("#fff",emit=.4,alpha=.8); [tube([(X+2.2+.15*i,-1.3,3.2+.1*i),(X+2.75+.1*i,-1.2,2.4),(X+2.35+.15*i,-1.2,1.4-.1*i)],[.005,.05,.005],w) for i in range(1)]; 0
    [cyl((x,2.2,2),.2,4.8,glaze("#c8372a")) for x in(-2.35,2.4)]; petals(22,"#ffb0c0")
def vase(x,y,s,seed=1,shape=0,rot=0):
    pr=[[(.01,0),(.62,0),(.66,.08),(.62,.3),(.95,1.0),(1.32,2.0),(1.25,2.75),(.8,3.3),(.42,3.65),(.38,4.1),(.55,4.45),(.5,4.46),(.33,4.1)],[(.01,0),(.5,0),(.9,.5),(1.05,1.1),(.75,1.7),(.4,2.0),(.36,2.6),(.46,2.9),(.4,2.9),(.3,2.6)]][shape]
    m=bpy.data.materials.new("bw"); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=next(q for q in n if q.type=="BSDF_PRINCIPLED"); b.inputs["Roughness"].default_value=.08; b.inputs["Coat Weight"].default_value=1
    tc=n.new("ShaderNodeTexCoord"); sp=n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Object"],sp.inputs[0])
    def M(op,a,b_=None,c=None):
        q=n.new("ShaderNodeMath"); q.operation=op
        for i,v in enumerate((a,b_,c)):
            if v is None: continue
            (l.new(v,q.inputs[i]) if hasattr(v,"links") else setattr(q.inputs[i],"default_value",v))
        return q.outputs[0]
    ang=M("ARCTAN2",sp.outputs[1],sp.outputs[0]); z=sp.outputs[2]; H=pr[-3][1]
    def band(c,w): return M("LESS_THAN",M("ABSOLUTE",M("SUBTRACT",z,c)),w)
    # vines: bright band around a wavy line, plus blossoms on a grid
    wave=M("ABSOLUTE",M("SUBTRACT",M("SUBTRACT",z,H*.47),M("MULTIPLY",M("SINE",M("MULTIPLY",ang,4)),.42*H/4.4))); vine=M("LESS_THAN",wave,.035)
    u=M("MULTIPLY",M("SUBTRACT",M("FRACT",M("ADD",M("MULTIPLY",ang,4/6.2832),.0)),.5),1.55); v1=M("MULTIPLY",M("SUBTRACT",M("SUBTRACT",z,H*.47),.0),1.0); r=M("SQRT",M("ADD",M("MULTIPLY",u,u),M("MULTIPLY",v1,v1))); th=M("ARCTAN2",v1,u); pet=M("LESS_THAN",r,M("MULTIPLY",M("ADD",M("ABSOLUTE",M("COSINE",M("MULTIPLY",th,3))),.75),.24)); ctr=M("LESS_THAN",r,.11)
    leaf=M("GREATER_THAN",M("SINE",M("MULTIPLY",ang,24)),M("ADD",M("MULTIPLY",M("ABSOLUTE",M("SUBTRACT",z,H*.2)),4.2),-.2)); top=M("GREATER_THAN",M("SINE",M("MULTIPLY",ang,20)),M("ADD",M("MULTIPLY",M("ABSOLUTE",M("SUBTRACT",z,H*.74)),6),-.1))
    t=M("MAXIMUM",vine,M("SUBTRACT",pet,ctr))
    for e in(leaf,top,band(H*.06,.05),band(H*.31,.02),band(H*.335,.012),band(H*.645,.02),band(H*.67,.012),band(H*.97,.05),band(H*.86,.02)): t=M("MAXIMUM",t,e)
    ns=n.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value=3; r_=n.new("ShaderNodeValToRGB"); r_.color_ramp.elements[0].color=hexc("#12339a"); r_.color_ramp.elements[1].color=hexc("#3f6fd8"); l.new(ns.outputs[0],r_.inputs[0]); mx=n.new("ShaderNodeMix"); mx.data_type="RGBA"; l.new(t,mx.inputs[0]); mx.inputs[6].default_value=hexc("#f4f8ff"); l.new(r_.outputs[0],mx.inputs[7]); l.new(mx.outputs[2],b.inputs["Base Color"])
    return lathe(pr,m,(x,y,0),(0,0,rot),s,seg=128)
def porcelain():
    sky([(0,"#0d1636"),(.5,"#1b2c66"),(1,"#0a1130")],"#8aa2e8",.4); night(1100,"#ffffff",900,"#8fb4ff"); view(dof=.5,pitch=11,cz=2.65); ground(glaze("#141f4a",vary=.2),0); vase(0,.6,1.18,rot=-45); vase(-1.75,-.6,.62,2,1,-45); 
    bk=mat("#3b2a2a",vary=.3); br=[]; R.seed(9); branch((.05,.6,5.1),(.35,0,1),2.0,.07,bk,3,br,.3); branch((-.05,.6,5.1),(-.7,0,.8),1.8,.06,bk,2,br,.3); [flower((p.x,p.y-.12,p.z),R.uniform(.14,.24),mat("#ff8fae",sss=.4,emit=.15),mat("#ffd24a"),5,(R.uniform(50,100),0,0),18,.48,1,.75) for p in br]
    dish(1.75,-.9,.85,"#f4f8ff","#2f63bd"); [torus((1.75,-.9,.2),r,.015,glaze("#2f63bd")) for r in(.3,.45)]; bowl(1.75,-.9,.45,"#f4f8ff","#2f63bd",h=.42); petals(18,"#ff9fbb"); motes(24,"#bcd0ff",8)
def opera():
    sky([(0,"#2a0812"),(.5,"#5a1020"),(1,"#1a0510")],"#a85a5a",.35); night(1100,"#fff0dc",1100,"#ffb04a"); view(dof=.5,pitch=4,cz=2.8)
    for i in range(16): x=-3+6*i/15; tube([(x,3,-1),(x+.05*math.sin(i*2),3,7)],.24,mat("#8a1420",rough=.45,sheen=.6),smooth=False)
    s=mat("#e0281e",rough=.35,coat=.6); w=mat("#fdf6ea",rough=.35,coat=.6); k=mat("#120c0d",rough=.3,coat=.7); g=gold()
    F=lambda o:o
    ball((0,0,2.55),(1.45,1.15,1.75),s)
    def on(x,z,rx,rz,m,rot=0,t=.06):
        y=-1.15*math.sqrt(max(.02,1-(x/1.45)**2-((z-2.55)/1.75)**2)); d=Vector((x/1.45**2,y/1.15**2,(z-2.55)/1.75**2)).normalized(); o=ball((x,y,z),(rx,rz,t),m); o.rotation_mode="QUATERNION"; q=d.to_track_quat("Z","Y"); o.rotation_quaternion=q@Euler((0,0,math.radians(rot))).to_quaternion(); return o
    for d in(-1,1):
        on(d*.62,2.85,.5,.27,w,d*18); on(d*.6,2.83,.42,.19,k,d*16,.09); on(d*.56,2.84,.17,.14,w,0,.12); on(d*.55,2.84,.09,.1,k,0,.15); on(d*.52,2.86,.03,.03,mat("#fff",emit=3),0,.175)
        on(d*.62,3.42,.62,.15,k,d*32,.08); on(d*.92,3.7,.3,.09,k,d*50,.07); on(d*.95,2.1,.32,.42,w,-d*20,.05); on(d*.98,2.1,.2,.28,s,-d*20,.07); on(d*.28,2.15,.12,.09,k,d*25,.07)
    on(0,3.62,.13,.55,w); on(0,3.62,.07,.42,k,0,.09); ball((0,-1.14,2.42),(.2,.22,.36),s); on(0,1.62,.42,.15,mat("#a3121a",rough=.2,coat=1),0,.08); on(0,1.62,.34,.02,k,0,.11)
    for i in range(60): a=math.radians(200+140*i/59); x=math.cos(a)*1.15; z=2.0+math.sin(a)*.75; y=-1.0+.25*abs(math.cos(a)); tube([(x,y,z),(x*1.1,y-.2,z-.9),(x*.95+R.uniform(-.1,.1),y-.1,z-2.0-R.uniform(0,.5))],[.05,.05,.008],k,res=2) if abs(x)>.0 else 0
    lathe([(1.35,0),(1.42,.2),(1.2,.75),(.7,1.15),(.01,1.25)],mat("#1f4fae",rough=.3,metal=.3,coat=.6),(0,.12,3.95)); lathe([(1.42,0),(1.5,.12),(1.42,.28)],g,(0,.12,3.9))
    for i in range(11): a=math.radians(180+18*i); ball((math.cos(a)*1.46,.12+math.sin(a)*1.4,4.3),.15,mat(["#ff5a5a","#4fd0ff","#ffd24a"][i%3],rough=.1,coat=1,emit=.2)); lathe([(.09,0),(.12,.2),(.01,.45)],g,(math.cos(a)*1.4,.12+math.sin(a)*1.34,4.42))
    for d in(-1,1):
        for q in range(5): ball((d*(.45+.42*q),.0-.05*q,5.35+.38*math.sin(q*.75)-.05*q),(.24,.24,.24),mat("#ff5f7a" if q%2 else "#fff0f0",rough=.7,sss=.4)) if q<4 else 0
        tube([(d*.5,.2,5.0),(d*1.1,.3,6.0),(d*2.4,.2,6.35),(d*2.9,.0,5.2)],[.06,.05,.02],mat("#c98a3a")); [tube([(p[0],p[1],p[2]),(p[0]+d*.12,p[1],p[2]-.35)],[.03,.003],mat("#e8b35a"),smooth=False) for p in spline([(d*.8,.25,5.6),(d*1.1,.3,6.0),(d*2.4,.2,6.35),(d*2.9,.0,5.2)],9)]
        for q in range(16): tube([(d*1.55,.0+R.uniform(-.1,.1),3.7),(d*1.6,-.1,2.6),(d*(1.6+R.uniform(-.1,.1)),-.1,1.2)],.016,mat("#ffb52e"),res=1)
        ball((d*1.55,0,3.75),.2,mat("#4fd0ff",coat=1,rough=.1))
def guqin():
    sky([(0,"#fff1c6"),(.5,"#ffe5a6"),(1,"#f3bb5c")],"#ffeccb",.85); lamp((-7,-7,9),1200,"#fff0d0",3); lamp((6,8,7),1300,"#ffd28a",4); view(dof=.45,pitch=20,cz=2.1,height=6.6)
    ground(mat("#e9bf6e",rough=.6,vary=.1,vscale=.5),0); ball((1.0,40,15.5),4.4,mat("#fff6d6",emit=1.2)); [peak(x,y,h,w,mat(c,rough=1),x+2,1.1,.3,z=-1) for x,y,h,w,c in((-6,22,9,7,"#eebd68"),(5,24,10.5,8,"#e8b05a"),(0,34,14,13,"#f3cb82"))]; mist(16,2.5,6,"#ffeebf",.8,60)
    w=mat("#7a2414",rough=.12,coat=1,vary=.35,vscale=1.3); g=gold()
    with made() as q:
        pts=[(-3.0,-.42),(-2.9,-.55),(-1.7,-.6),(-1.55,-.5),(-1.35,-.62),(1.5,-.7),(1.65,-.56),(1.85,-.72),(2.9,-.72),(3.0,-.6),(3.0,.6),(2.9,.72),(1.85,.72),(1.65,.56),(1.5,.7),(-1.35,.62),(-1.55,.5),(-1.7,.6),(-2.9,.55),(-3.0,.42)]
        o=slab(pts,.3,w,bevel=.08); o.rotation_euler=rad(-90,0,0); 
        for i in range(7): y=-.42+.14*i; tube([(-2.85,y*.8,.2),(2.55,y,.24)],.012,mat("#fffbe6",metal=.6,rough=.2,emit=.2),smooth=False)
        for i in range(13): x=-2.2+4.2*(1-.5**(i/4.5))/(1-.5**(12/4.5)); ball((x,-.58,.16),(.05,.05,.02),g,seg=12)
        box((2.6,0,.2),(.12,1.25,.12),mat("#3a120a",coat=1,rough=.2)); [ball((2.8,-.42+.14*i,-.22),(.06,.06,.12),glaze("#4fae8a")) for i in range(7)]
        for i in range(14): tube([(2.85,-.65,.0),(3.0,-.85,-.4),(2.95+R.uniform(-.1,.1),-.9,-1.0)],.014,mat("#d8322a"),res=1)
    q.place((0,.2,1.45),(24,0,26),.98); k=mat("#5a2a16",rough=.3,coat=.6,vary=.2); 
    for x,y in((-1.5,-.4),(1.4,1.0)): box((x,y,.55),(.35,1.3,1.1),k,(0,0,26),bevel=.06)
    lathe([(.35,0),(.45,.1),(.6,.4),(.55,.75),(.62,.82),(.5,.8)],g,(-1.7,-1.6,0)); steam(-1.7,-1.6,.95,2,1.1,"#fff8e0"); 
    for d,c in((-1,0),(1,1)):
        for k_ in range(4): cloud(d*(2.5+.2*k_),2.5+k_,.2+k_*.0,.9,mat("#fff4d6",rough=1,sss=.5),k_+c)
    P=petal(1,.36,mat("#ff9a4a",sss=.4),.3,.6); sprinkle(P,34,(-2.7,2.7),(-2,4),(.1,6.4),(.14,.24)); m=mat("#fffbe0",emit=1.4); 
    for i in range(3): tube([(-2.6+5.2*t/12,-.6-.1*i,3.0+.35*i+.35*math.sin(t*.7+i*.6)) for t in range(13)],[.004,.02,.004],m)
