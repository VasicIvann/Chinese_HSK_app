from kit import *
from kit import _obj
import kit
from places import tree,willow,pavilion
from nature import pine
FAM="places"; ORDER="garden terraces heaventemple huangshan leshan potala".split()
def rockery(x,y,s,k=0,c="#c9ccc6",d="#8f9690"):
    m=mat(c,color2=d,vscale=1.6,rough=.85,bump=.5,bscale=5); rr=random.Random(k)
    for i in range(6):
        o=ball((x+rr.uniform(-.5,.5)*s,y+rr.uniform(-.2,.2)*s,(.35+.42*i)*s),1,m,seg=40)
        for p in o.data.vertices: p.co*=1+.55*noise.noise(p.co*1.7+Vector((k*3.1+i,k,0)))
        q=(1-.09*i)*s; o.scale=(.62*q,.45*q,.5*q)
def garden():
    sky([(0,"#e2efdd"),(.5,"#f5f9ee"),(1,"#a5d3e6")],"#fafcf4",.9); day(1100); view(dof=.45,pitch=9,cz=2.75); kit.water(color="#7fc0b0",waves=.07,z=0); wl=mat("#fdfaf3",rough=.9); tl=mat("#5a6068",rough=.55); N=60; r=1.75; Z=2.55
    ring=[(r*math.cos(6.283*i/N),Z+r*math.sin(6.283*i/N)) for i in range(N)]; slab([(-4.2,.1),(4.2,.1),(4.2,4.95),(-4.2,4.95)],.4,wl,(0,1.6,0),bevel=.01,holes=[ring]); torus((0,1.38,Z),r+.06,.09,tl,(90,0,0),seg=90)
    for d in(-1,1):
        for k in range(8): box((0,1.6+d*(.08+.07*k),5.28-.045*k),(8.5,.1,.05),tl,bevel=.01)
    [tube([(-4.2+.2*i,1.6+d*.02,5.34),(-4.2+.2*i,1.6+d*.72,4.95)],.055,tl,smooth=False,res=3) for i in range(43) for d in(-1,)]; tube([(-4.2,1.6,5.4),(4.2,1.6,5.4)],.1,tl,smooth=False); box((0,1.2,.1),(3.4,1.2,.3),mat("#d9d4c8",vary=.1),bevel=.03); [box((0,.45-.3*i,.08-.03*i),(1.7,.3,.14),mat("#e2ddd0"),bevel=.02) for i in range(2)]
    ground(mat("#a9d080",vary=.2),.12,.04,size=30,y0=2.0); pavilion((.15,6.8,.15),.92,"#4f8f7a"); tree(-1.25,5.0,.1,1.15,"#8dc05c"); tree(1.35,5.6,.1,1.2,"#f2a0b8"); [bamboo(x,2.6,6.4,.09,.02,seed=i,leaves=12) for i,x in enumerate((-3.0,-2.6,2.7,3.05))]; rockery(-2.35,.5,.95,3); rockery(2.4,.6,.72,7)
    lm=mat("#5da68a",rough=.5); [cyl((x,y,.03),q,.03,lm,seg=24,bevel=.01) for x,y,q in((-1.7,-1.0,.36),(-1.2,-1.5,.3),(1.8,-1.0,.38),(1.4,-1.6,.28),(2.2,-1.7,.32),(-2.2,-1.8,.3))]; [flower((x,y,.14),.38,mat("#ff9dc0",sss=.4),mat("#ffd24a"),8,(8,0,0),38,.3,2) for x,y in((-1.5,-1.2),(1.7,-1.3))]
    for x,y,a,c in((-.3,-1.1,20,"#ff7a3a"),(.35,-1.5,-30,"#ffffff"),(.05,-2.0,160,"#ffb03a")):
        with made() as f: fuse([ball((0,0,0),(.34,.12,.1)),ball((-.22,0,0),(.16,.13,.1))],mat(c,rough=.2,coat=1,color2="#ff5a2a" if c=="#ffffff" else None,vscale=4),.02,3); [slab([(.25,0),(.55,d*.17),(.45,0)],.02,mat(c),(0,0,0),(90,0,0),bevel=.004) for d in(-1,1)]
        f.place((x,y,.04),(0,0,a),.8)
    wn=mat("#5a6068"); [ (torus((d*3.0,1.36,2.9),.0001,.0001,wn)) for d in()]; kit.petals(22)
def terraces():
    sky([(0,"#ffe6bf"),(.5,"#fff5e2"),(1,"#9fd0ea")],"#fff8ec",.88); day(1100,warm="#ffeccc"); view(dof=.35,pitch=22,cz=2.7,height=7.2); W=mat("#bfe3e8",rough=.06,coat=1); W2=mat("#ffe0a8",rough=.08,coat=1); G=[mat(c,vary=.2,sss=.2) for c in("#8cc454","#a5d060","#7ab54a","#c5d860")]; E=mat("#a87a48",rough=.9,vary=.2)
    def f(x,k): return .55*math.sin(x*.75+k*.35)+.35*math.sin(x*1.5-k*.6)+.05*x*x*(1 if k%2 else .7)
    for k in range(17):
        y0=-3.0+k*.92; z=-.35+k*.3+.012*k*k; P=[(-6+.25*i,y0+f(-6+.25*i,k)) for i in range(49)]
        v=[];fa=[]
        for i,(x,y) in enumerate(P): v+=[(x,y,z),(x,y+2.6,z),(x,y,z-.42)]
        for i in range(len(P)-1): a=i*3; fa+=[(a,a+3,a+4,a+1),(a+2,a+5,a+3,a)]
        me=bpy.data.meshes.new("t"); me.from_pydata(v,[],fa); me.update(); o=_obj(me,G[k%4] if k%3 else (W if k%2 else W2)); me.materials.append(E); [setattr(p,"material_index",1) for i,p in enumerate(me.polygons) if i%2]
        tube([(x,y,z+.03) for x,y in P],.07,mat("#8fae4a",vary=.3),res=3)
        if k%3: b=petal(1,.06,G[(k+1)%4],.3,.45); [copy(b,(x+R.uniform(-.1,.1),y+.18+.22*q+R.uniform(-.03,.03),z),(R.uniform(60,88),0,R.uniform(0,360)),R.uniform(.16,.26)) for x,y in P[14:35] for q in range(3)]; b.hide_render=True
    [peak(x,y,h,w,mat(c,rough=1),x+5,1.1,.28,z=5) for x,y,h,w,c in((-5,20,4.5,6,"#b5d2bd"),(4.5,22,5.4,7,"#a3c5c4"))]; mist(13,6.0,3.2,"#fff4e0",.85,60); mist(6,3.6,1.6,"#fff4e0",.35,60)
    with made() as b_: # buffalo and child
        c=clay("#6f6a72"); fuse([ball((0,.5,1.0),(.62,1.0,.6)),ball((0,-.5,1.35),(.42,.5,.42)),ball((0,-.95,1.2),(.27,.3,.24))]+[tube([(dx,dy,.8),(dx,dy,.1)],[.2,.17]) for dx in(-.35,.35) for dy in(-.05,1.1)],c,.045,6); [tube([(d*.25,-.45,1.7),(d*.75,-.4,1.85),(d*.95,-.55,2.2)],[.11,.08,.015],mat("#e8dcc0",coat=.4)) for d in(-1,1)]; [ball((d*.27,-.85,1.45),.06,glaze(EYE)) for d in(-1,1)]; [ball((d*.52,-.4,1.45),(.22,.08,.12),c,(0,d*20,0)) for d in(-1,1)]; person((0,.45,1.5),.38,"#e8564a","#fff",style="none",arms=((-.7,1.5),(.8,2.0)),extra=lambda: lathe([(1.02,0),(.55,.28),(.02,.66)],mat("#dcb568",vary=.2,vscale=9),(0,.02,3.05),smooth=False))
    b_.place((-.85,-.9,.18),(0,0,38),.72)
    for x,y,z in((1.5,7.2,3.2),(2.1,7.6,3.35),(1.0,8.0,3.5)):
        with made() as h: box((0,0,.4),(.8,.6,.8),mat("#c9955a",vary=.2),bevel=.02); slab([(-.6,.75),(.6,.75),(0,1.35)],1.0,mat("#7a5a3a",vary=.3,vscale=6),bevel=.02); box((0,-.32,.35),(.2,.03,.45),mat("#5b3a22"),bevel=0)
        h.place((x,y,z),(0,0,R.uniform(-20,20)),.75)
    [tree(x,y,z,.5,"#6fae4c") for x,y,z in((-2.4,5.2,2.5),(-2.0,8.4,3.7),(2.9,5,2.4),(2.6,-.4,.5))]
def heaventemple():
    sky([(0,"#e3ecf6"),(.5,"#f5f9fc"),(1,"#7fb8ea")],"#f8fbff",.9); day(1150); view(dof=.45,pitch=9,cz=2.9,height=7.1); st=mat("#f7f3ea",rough=.7); ground(mat("#d9d6cc",rough=.8,vary=.06),0); [box((0,-3+y*.8,.004),(3.0,.02,.01),mat("#b9b4a8"),bevel=0) for y in range(8)]; X,Y=0,4.4
    bl=mat("#274f9f",rough=.3,coat=.6); bd=mat("#1d3c80",rough=.35,coat=.5); red=mat("#c8322a",rough=.4,coat=.3); g=gold(); z=0
    for r,h in((3.5,.34),(3.0,.34),(2.5,.34)):
        cyl((X,Y,z+h/2),r,h,st,seg=80,bevel=.03); [cyl((X+math.cos(a)*(r-.08),Y+math.sin(a)*(r-.08),z+h+.12),.035,.26,st,seg=10,bevel=0) for a in [6.283*i/44 for i in range(44)]]; torus((X,Y,z+h+.2),r-.08,.03,st,seg=80); z+=h
    [box((0,Y-3.7+.17*i,.05+.085*i),(1.35,.2,.1),st,bevel=.008) for i in range(13)]
    for t,(r,h,ro,rh) in enumerate(((1.75,1.15,2.35,.5),(1.4,.42,1.95,.46),(1.08,.4,1.55,1.05))):
        cyl((X,Y,z+h/2),r,h,mat("#d8412f",rough=.5),seg=60,bevel=0); [cyl((X+math.cos(a)*r*1.02,Y+math.sin(a)*r*1.02,z+h/2),.055,h,red if t else mat("#a8241c",coat=.4),seg=12,bevel=0) for a in [6.283*i/(24-4*t) for i in range(24-4*t)]]; torus((X,Y,z+h-.1),r*1.05,.09,mat("#2f8f7a",rough=.4),seg=60); torus((X,Y,z+h-.24),r*1.045,.035,g,seg=60); [box((X+math.cos(a)*r*1.0,Y+math.sin(a)*r*1.0,z+h*.4),(.3,.04,h*.62),mat("#f0b85a",emit=.15),(0,0,math.degrees(a)+90),bevel=0) for a in [6.283*(i+.5)/24 for i in range(24)] if t==0]
        if t==2: box((X,Y-r-.12,z+h*.5),(.3,.05,.5),g,bevel=.01); box((X,Y-r-.15,z+h*.5),(.22,.04,.42),mat("#1f3f8a"),bevel=.005)
        z+=h; P=[(ro,-.06),(ro*.97,.0),(ro*.8,rh*.22),(ro*.62 if t<2 else ro*.5,rh*.5),((1.4,1.08)[t]*1.0 if t<2 else .1,rh)]; lathe(P,bl,(X,Y,z),seg=90)
        for i in range(56): a=6.283*i/56; tube([(X+math.cos(a)*q,Y+math.sin(a)*q,z+h_+.03) for q,h_ in spline(P[1:],3)],.028,bl if i%2 else bd,res=1); ball((X+math.cos(a)*ro*.985,Y+math.sin(a)*ro*.985,z-.01),.045,g,seg=8)
        torus((X,Y,z-.05),ro,.035,g,seg=80); z+=rh-.04
    lathe([(.1,0),(.22,.1),(.1,.24),(.2,.42),(.24,.55),(.1,.8),(.01,.95)],gold(rough=.18),(X,Y,z-.02))
    [kit.cloud(x,14,z_,s,None,i) for i,(x,z_,s) in enumerate(((-2.9,6.6,1.4),(3.0,7.2,1.3),(-2.6,3.2,1.0),(3.1,4.2,.9)))]; [pine(d*x,y,0,s,"#4d8a6a") for d in(-1,1) for x,y,s in((2.9,1.6,1.1),(3.3,3.4,1.3))]
    person((-.75,-1.4,0),.42,"#4f8fc9","#fff",arms=((-.9,1.2),(1.0,2.8)),rot=(0,0,10)); person((.7,-1.3,0),.4,"#ff8fa6","#fff",style="lady",female=True,arms=((-1.0,2.6),(.9,1.2)),rot=(0,0,-12)); [flower((d*R.uniform(1.9,2.6),R.uniform(-1.9,-.9),.2),.22,mat(c,sss=.4),mat("#ffd24a"),6,(45,0,0),20) for d in(-1,1) for c in("#ff8fa6","#ffe28a","#fff","#ffb3c4","#ff8fa6")]
def huangshan():
    sky([(0,"#f6d9c0"),(.5,"#fbe6d2"),(1,"#7fb5e0")],"#fff0de",.7); day(1500,warm="#ffe2b8"); view(dof=.35,pitch=8,cz=2.9); 
    for i,(x,y,h,w,c,d) in enumerate(((-2.3,3,5.3,1.15,"#b9a894","#8f8576"),(-.9,6.5,6.6,1.05,"#c2b3a2","#9a9084"),(2.35,4,6.4,1.25,"#b5a592","#877e72"),(1.0,9.5,7.2,1.2,"#ccc0b4","#a89f98"),(-3.2,11,8.4,1.5,"#d2c9c2","#b5aeab"),(3.4,13,9.0,1.7,"#d8d0cb","#bdb7b7"),(0,20,9.2,2.0,"#e0dad8","#c9c6cb"))): karst(x,y,h,w,mat(c,color2=d,vscale=1.3,rough=.95,bump=.9,bscale=6),i+3,z=-1.2)
    pn=mat("#3f7a4f",rough=.9,sss=.2,vary=.25); tk=mat("#6b4a34",rough=.9)
    def wp(x,y,z,s,d): # the wind-bent pine of the cliffs
        tube([(x,y,z),(x+d*.15*s,y-.1,z+.6*s),(x+d*.05*s,y-.1,z+1.2*s),(x+d*.35*s,y-.1,z+1.7*s)],[.13*s,.08*s],tk)
        for dx,dz,l in((.75,.75,1.1),(-.35,1.05,.75),(.95,1.25,1.0),(.3,1.75,.95)):
            tube([(x+d*.08*s,y-.1,z+dz*s-.1*s),(x+d*dx*s,y-.15,z+dz*s)],[.05*s,.03*s],tk)
            for _ in range(13): ball((x+d*(dx+R.uniform(-.5,.5)*l)*s,y-.15+R.uniform(-.25,.25)*s,z+(dz+.08+R.uniform(-.05,.07))*s),(R.uniform(.2,.32)*s,R.uniform(.2,.3)*s,.1*s),pn,seg=12)
    wp(-2.0,2.0,3.6,1.15,1); wp(2.1,2.8,4.6,1.0,-1); wp(-.9,5.5,5.2,.8,1); wp(1.0,8.6,5.8,.85,-1); wp(2.6,1.6,1.9,1.0,-1); wp(-2.5,1.4,1.7,.85,1)
    cm=mat("#ffffff",rough=1,sss=.6); [kit.cloud(x,y,z,s,cm,i) for i,(x,y,z,s) in enumerate(((-1.7,-.6,.0,1.3),(1.7,-.8,-.1,1.4),(0,.4,.25,1.3),(-2.9,2.0,1.0,.9),(3.0,2.2,.9,.9),(.35,5,1.5,1.1),(-2.4,8,3.2,.9),(2.2,8,2.7,1.0),(0,-1.6,-.6,1.5),(-.3,12,3.6,1.1)))]; mist(8.5,1.6,2.6,"#fff0e0",.4,50); mist(15,3.4,3.4,"#fff0e0",.5,60)
    b=mat("#5a5a6a"); [tube([(x-.22*s,1,z+.1*s),(x-.08*s,1,z+.13*s),(x,1,z),(x+.08*s,1,z+.13*s),(x+.22*s,1,z+.1*s)],[.004,.02*s,.02*s,.004],b,res=2) for x,z,s in((.2,5.4,.9),(.6,5.7,.9),(-.2,5.8,.7))]
def leshan():
    sky([(0,"#2a1a2e"),(.5,"#3a2440"),(1,"#10122e")],"#9a7a9a",.34); night(1200,"#ffe0c4",1100,"#ff9a5a"); view(dof=.45,pitch=9,cz=2.9,height=7.1); stars(50); kit.water(color="#23304f",waves=.12,z=0); rk=mat("#a5543a",color2="#74352a",vscale=1.1,rough=.95,bump=.8,bscale=4)
    for x,y,s,k in((-3.1,2.6,(1.55,2.0,4.6),1),(3.1,2.6,(1.55,2.0,4.6),2),(0,5.2,(4.2,2.2,6.2),3),(-2.3,1.2,(.9,1.0,1.3),4),(2.4,1.1,(.9,1.0,1.2),5)):
        o=ball((x,y,s[2]*.35),1,rk,seg=70)
        for p in o.data.vertices: p.co*=1+.3*noise.noise(p.co*2.0+Vector((k*3.1,k,0)))
        o.scale=s
    b=mat("#c9805a",color2="#a8603f",vscale=1.2,rough=.85,bump=.25,bscale=8,emit=.05); X,Y=0,2.0
    fuse([ball((X,Y+.6,3.3),(1.15,.75,1.25)),ball((X,Y+.6,4.1),(1.3,.6,.5)),ball((X,Y+.35,2.2),(1.5,.9,.6))]+[tube([(X+d*1.15,Y+.5,4.1),(X+d*1.4,Y+.1,3.2),(X+d*1.05,Y-.65,2.5)],[.42,.36,.27]) for d in(-1,1)]+[tube([(X+d*.72,Y+.3,2.3),(X+d*.78,Y-.75,2.25),(X+d*.72,Y-.85,1.2),(X+d*.7,Y-.8,.5)],[.55,.52,.42,.4]) for d in(-1,1)]+[ball((X+d*.7,Y-1.05,.38),(.42,.62,.25)) for d in(-1,1)]+[cyl((X,Y+.4,4.75),.42,.6),box((X,Y-.25,1.45),(1.5,.9,2.1),bevel=.2),box((X,Y-.2,.6),(2.1,.8,.8),bevel=.2)],b,.06,7)
    [ball((X+d*.92,Y-.88,2.5),(.27,.36,.14),b) for d in(-1,1)]; h=fuse([ball((X,Y+.3,5.45),(.72,.66,.8)),ball((X,Y+.1,5.1),(.55,.5,.4))],b,.045,6); [tube([(X+d*.74,Y+.35,5.6),(X+d*.8,Y+.3,5.1),(X+d*.74,Y+.3,4.75)],[.1,.13,.1],b) for d in(-1,1)]
    k=mat("#8a4a34",rough=.8); 
    for i in range(120): t=R.random(); a=R.uniform(0,6.283); e=math.acos(1-t*.95); n=Vector((math.sin(e)*math.cos(a),math.sin(e)*math.sin(a),math.cos(e))); p=(X+n.x*.76,Y+.32+n.y*.7,5.55+n.z*.78); (ball(p,.105,k,seg=10) if not(n.y<-.25 and n.z<.55) else None)
    ball((X,Y+.3,6.38),(.3,.28,.24),k); [ball((X+math.cos(a)*.24,Y+.28+math.sin(a)*.24,6.4+.1*math.sin(i)),.085,k,seg=10) for i,a in enumerate([j*.52 for j in range(12)])]
    d_=mat("#5b2a20"); [tube([(X+d*.12,Y-.37,5.5),(X+d*.28,Y-.4,5.44),(X+d*.45,Y-.3,5.5)],[.012,.03,.012],d_) for d in(-1,1)]; [tube([(X+d*.1,Y-.34,5.72),(X+d*.28,Y-.36,5.8),(X+d*.48,Y-.24,5.7)],[.012,.028,.01],d_) for d in(-1,1)]; tube([(X-.17,Y-.42,5.0),(X,Y-.47,4.95),(X+.17,Y-.42,5.0)],[.012,.028,.012],d_); ball((X,Y-.42,5.28),(.09,.11,.17),b); ball((X,Y-.38,5.86),.05,gold())
    fo=mat("#b06a48",rough=.85)
    for i in range(3): tube([(X-.75+.2*i,Y+.0,4.45),(X-.45+.2*i,Y-.2,3.7),(X+.1+.17*i,Y-.27,3.05),(X+.85,Y-.3,2.75-.1*i)],[.03,.055,.05,.02],fo,res=3)
    for i in range(6): z0=2.35-.32*i; tube([(X-.62,Y-.98,z0+.12),(X-.3,Y-.86,z0-.12),(X,Y-.8,z0-.2),(X+.3,Y-.86,z0-.12),(X+.62,Y-.98,z0+.12)],[.02,.05,.055,.05,.02],fo,res=3)
    gm=mat("#3f6a44",rough=1,vary=.3); [ball((R.choice([-1,1])*R.uniform(1.7,3.4),R.uniform(1.6,4.2),R.uniform(3.6,6.6)),R.uniform(.18,.42),gm,seg=12) for _ in range(90)]; [ball((R.uniform(-2.4,2.4),4.6,R.uniform(6.7,7.4)),R.uniform(.25,.5),gm,seg=12) for _ in range(40)]
    with made() as q: fuse([ball((0,0,.12),(1.0,.32,.22)),ball((.92,0,.26),(.3,.12,.1)),ball((-.92,0,.26),(.3,.12,.1))],mat("#6b3a2a",vary=.2),.04,4); person((-.35,0,.14),.3,"#4f7fc9","#fff",emit=.1); kit.lantern((.65,0,.75),.13,"#ff8a2a",6)
    q.place((-.95,-1.2,0),(0,0,10),.95); clone(q,(1.55,-.55,0),(0,0,-160),.7); glow((-.3,-1.4,.9),30,"#ffb056",.1); L=bpy.data.lights.new("s","SPOT"); L.energy=3000; L.color=(1,.82,.6); L.spot_size=.6; L.spot_blend=.9; o=link(bpy.data.objects.new("s",L)); o.location=(-3,-8,1.5); o.rotation_euler=(Vector((0,2,4))-Vector((-3,-8,1.5))).to_track_quat("-Z","Y").to_euler(); motes(34,"#ffc98a",7)
def potala():
    sky([(0,"#fff0c8"),(.5,"#ffe2a0"),(1,"#f0ae52")],"#ffeecb",.88); lamp((-7,-8,9),1500,"#fff0d0",3); lamp((6,8,8),900,"#ffd08a",4); view(dof=.45,pitch=10,cz=3.0,height=7.3); g=gold("#ffc83a",rough=.2); W=mat("#fff6e4",rough=.8); Rr=mat("#a8281c",rough=.7); wn=mat("#4a1a10",rough=.6); yl=mat("#f2c04a",rough=.6)
    gm=mat("#c9a04a",color2="#a57f38",vscale=1.2,rough=.95,bump=.5,bscale=6); [peak(x,y,h,w,mat(c,rough=1),x+4,1.2,.42,z=-.5,snow=(mat("#fff8e6",rough=.9),.45)) for x,y,h,w,c in((-4.6,20,8.6,6.5,"#d9b06a"),(4.4,22,9.6,7,"#d2a660"),(0,30,10.5,11,"#e6c488"))]; mist(14,3.0,4.5,"#fff0cc",.75,60)
    o=ball((0,5.4,-.4),1,gm,seg=80); 
    for p in o.data.vertices: p.co*=1+.16*noise.noise(p.co*2.4)
    o.scale=(4.6,3.0,3.1); Y=4.4
    def block(x,z,w,h,m,n,rows,y=0,top=Rr,d=1.4,ta=.1):
        slab([(x-w/2,z),(x+w/2,z),(x+w/2-ta*w*.5,z+h),(x-w/2+ta*w*.5,z+h)],d,m,(0,Y+y,0),bevel=.01); slab([(x-w/2+ta*w*.5-.03,z+h),(x+w/2-ta*w*.5+.03,z+h),(x+w/2-ta*w*.5+.03,z+h+.13),(x-w/2+ta*w*.5-.03,z+h+.13)],d+.08,top,(0,Y+y,0),bevel=.01); f=Y+y-d/2-.01
        for r_ in range(rows):
            zz=z+h*(r_+.62)/(rows+.2); ww=w*(1-ta*(zz-z)/h)
            for i in range(n): xx=x-ww/2+ww*(i+.7)/(n+.4); box((xx,f,zz),(.1,.03,.19),wn,bevel=0); box((xx,f-.02,zz+.13),(.17,.05,.04),mat("#fff0c0") if m is Rr else Rr,bevel=0)
    block(-2.15,2.0,1.6,1.5,W,6,3,-.15); block(2.2,1.95,1.7,1.45,W,6,3,-.15); block(0,1.55,3.1,1.55,W,11,3,-.45); block(-1.05,3.0,1.2,1.1,W,5,2,-.1); block(1.15,3.0,1.2,1.05,W,5,2,-.1); block(0,3.0,1.75,1.75,Rr,7,4,-.15,yl); block(-1.95,3.55,.95,.55,yl,4,1,.1); block(1.95,3.5,1.0,.55,W,4,1,.1)
    for x,z,w in((-.5,4.92,.75),(.5,4.92,.75),(0,5.05,.95),(-1.1,4.2,.5),(1.15,4.15,.5)):
        with made() as q: roof(1.6,1.1,.55,g,g,0,.3,.26,rows=12); lathe([(.05,0),(.1,.08),(.03,.2),(.06,.3),(.01,.45)],g,(0,0,.55))
        q.place((x,Y-.1,z),scale=w*.72)
    st=mat("#fff1d6",rough=.8); [ [box((d*(2.6-.23*i),2.6+.02*i-.5*0,.12+.115*i+1.0*0),(.34,.5,.12),st,bevel=.01) for i in range(17)] for d in(-1,1)]; [tube([(d*2.75,2.35,.35),(d*.1,2.4,1.75+.3)],.05,Rr,smooth=False) for d in(-1,1)]
    ground(mat("#e2be6a",vary=.2),0,.05); cs=["#2f6fd0","#fffaf0","#e2382c","#3fa35a","#ffc62e"]
    for a,b,n in(((-2.9,-.6,5.6),(.4,-.2,2.0),17),((2.9,-.5,5.2),(-.5,-.4,1.3),18)):
        A,B=Vector(a),Vector(b); pt=lambda t:A.lerp(B,t)-Vector((0,0,.55*math.sin(math.pi*t))); tube([tuple(pt(i/20)) for i in range(21)],.014,mat("#a86a3a")); 
        for i in range(n): p=pt((i+.6)/(n+.4)); slab([(-.13,0),(.13,0),(.12,-.3),(-.14,-.28)],.01,mat(cs[i%5],sss=.4,emit=.1),tuple(p),(R.uniform(-16,16),R.uniform(-8,8),R.uniform(-14,14)),bevel=0)
    [tree(d*x,y,0,.62,c) for d,x,y,c in((-1,2.5,-.6,"#a5b84a"),(1,2.4,-.8,"#e0a83a"),(-1,1.6,1.1,"#c9b24a"),(1,1.7,1.0,"#a5b84a"))]; person((0,-1.4,0),.46,"#a8281c","#ffc84a",hair="#5b3a28",style="none",arms=((-.35,1.9,-.7),(.35,1.9,-.7))); [kit.cloud(x,9,z,s,mat("#fff6e2",rough=1,sss=.5),i) for i,(x,z,s) in enumerate(((-2.6,6.4,.9),(2.8,6.9,1.0)))]; motes(40,"#fff0a8",5)
