from kit import *
FAM="zodiac"; ORDER="rat ox tiger rabbit dragon snake horse goat monkey rooster dog pig".split()
def meadow(c="#a9cf6d",sk=((0,"#fdeecb"),(.5,"#fbe3b4"),(1,"#a9d8ee")),n=220): sky(list(sk),"#fff3df",.85); day(1000); view(dof=.45); ground(mat(c,vary=.25,vscale=1.2),0,.1); grass(n,(-3,3),(-1.5,6),0,(.2,.55)); mist(12,1.2,3.2,sk[1][1],.8,40)
def daisies(n,cs=("#ffffff","#ffd0dc","#ffe28a")):
    for i in range(n):
        x,y=R.uniform(-2.6,2.6),R.uniform(-1.6,4); h=R.uniform(.2,.55)
        if abs(x)<1.4 and y>-1.1: continue
        tube([(x,y,0),(x+.04,y,h)],.018,mat("#6fae45"),smooth=False,res=1); flower((x+.04,y,h),R.uniform(.16,.26),mat(R.choice(cs),sss=.4),mat("#f7b52b"),6,(50,0,0),20,.32)
def rat():
    sky([(0,"#f7dcb0"),(.5,"#fbe7c6"),(1,"#f4cfa0")],"#fff0dc",.85); day(1050); view(dof=.4,cz=2.75)
    ground(mat("#e9b96f",vary=.2),0,.05); critter("#9aa3b2","#f4eef0","big","#f7b3b6",(.36,.26,.3),nose="#f08a92",tail=False,eye=.19)
    tube([(.8,1.2,.3),(1.9,.9,.25),(2.3,.2,.9),(1.9,.3,1.7),(2.3,.4,2.4)],[.12,.05],clay("#f3a5a6"))
    for s in(-1,1):
        for k in(-1,0,1): tube([(s*.4,-1.25,2.95),(s*1.1,-1.35,2.95+k*.12),(s*1.7,-1.2,2.95+k*.3)],[.012,.004],mat("#fff"),res=1)
    ch=mat("#ffc83a",rough=.45,sss=.4)
    o=slab([(-.95,0),(.95,0),(.95,.35),(-.95,.95)],1.0,ch,(0,-1.45,0),(0,0,0),.95,.05)
    for x,z,r in((-.5,.4,.17),(.1,.28,.13),(.45,.42,.09),(-.1,.55,.1)): ball((x,-1.94,z),(r,.06,r),mat("#e59a1e",rough=.6))
    gr=ball((0,0,0),(1,.55,.6),glaze("#ffd873"),seg=12)
    for _ in range(90): x=R.choice([-1,1])*R.uniform(1.1,2.6); copy(gr,(x,R.uniform(-1.5,1.5),.06+R.uniform(0,.15)),(R.uniform(0,90),R.uniform(0,90),R.uniform(0,360)),R.uniform(.07,.11))
    gr.hide_render=True
def ox():
    sky([(0,"#e8f2d8"),(.5,"#fdf0cd"),(1,"#9fd0ea")],"#fff5e2",.85); day(1000); view(dof=.45)
    water(color="#8fc3b8",waves=.12,z=.02); 
    for x,y,h,w,c in((-4,16,4.6,6,"#a9cfae"),(3.5,19,5.6,7,"#98c4b4"),(0,28,6.5,9,"#b8d6cf")): peak(x,y,h,w,mat(c,rough=1),x,1.1,.2)
    sh=mat("#7cc046",sss=.3)
    for y in range(0,14):
        for i in range(-6,7):
            for k in range(4): tube([(i*.75+(y%2)*.35,y*.9-1.9,0),(i*.75+(y%2)*.35+R.uniform(-.15,.15),y*.9-1.9,.35),(i*.75+(y%2)*.35+R.uniform(-.3,.3),y*.9-1.9,.55)],[.025,.004],sh,res=1) if abs(i*.75)>1.35 or y*.9-1.9<-1.2 or y>3 else 0
    critter("#8a5a3c","#c99a72","side","#e8b49a",(.55,.36,.4),"#e9c3a4",nose="#6b3d35",tail=False,nw=.0001,headw=.95)
    for s in(-1,1): ball((s*.26,-1.36,3.05),(.09,.05,.07),mat("#5b3428")); tube([(s*.6,0,4.2),(s*1.15,0,4.45),(s*1.55,-.1,4.95),(s*1.35,-.25,5.5)],[.2,.17,.1,.02],glaze("#f1dfb5",vary=.15)); ball((s*.55,-.95,.0),(.3,.35,.2),mat("#3b2620"))
    torus((0,-1.38,2.85),.2,.035,gold(),(80,0,0)); tube([(-.7,-.3,4.25),(0,-.55,4.45),(.7,-.3,4.25)],.05,mat("#d8362a")); flower((0,-.75,4.45),.3,mat("#ff6b5a",sss=.3),mat("#ffd64a"),6,(75,0,0),15)
def tiger(): import pilot; pilot.tiger()
def rabbit():
    meadow("#b9dc7d",((0,"#fbe9ef"),(.5,"#fde6da"),(1,"#a8d9f0"))); critter("#fffaf4","#fffaf4","long","#ffb9c4",(.36,.28,.3),"#ffffff",nose="#ff8c9d",tail=False,eye=.18,n=1.15,limb="#fff4ec"); daisies(46)
    for x,r in((-1.75,-20),(1.8,25)):
        with made() as g:
            lathe([(.01,-1.0),(.12,-.7),(.24,-.2),(.3,.15),(.22,.32),(.02,.36)],glaze("#ff8b2e",vary=.12)); 
            for k in range(7): a=k*.9; tube([(0,0,.3),(math.cos(a)*.12,math.sin(a)*.12,.7),(math.cos(a)*.35,math.sin(a)*.35,1.05)],[.04,.03],mat("#5fae3d",sss=.2),res=2)
        g.place((x,-1.2,.62),(15,r,0),.8)
    petals(24)
def dragon():
    sky([(0,"#1a0f3a"),(.45,"#2a1a5e"),(1,"#0a1230")],"#6d6bd0",.35); night(650,"#c3ccff",1300,"#ffb45e"); view(dof=.5); stars(90)
    sk=mat("#1fa07a",rough=.25,metal=.35,coat=1,vary=.35,vscale=6); g=gold(); be=mat("#ffd98a",rough=.3,metal=.5)
    pts=[(.25,-.3,4.3),(1.3,.2,4.7),(2.0,.6,3.7),(1.0,.5,2.7),(-.7,.3,2.6),(-1.9,.3,1.9),(-1.4,.0,.8),(.2,-.3,.5),(1.7,-.1,.9),(2.15,.3,1.9),(1.8,.6,2.7)]
    sp,rr=serpent(pts,.55,sk,be,g); dragonhead((-.35,-1.0,4.25),.95,sk,g,(6,0,14))
    for (x,y,z),s in(((1.65,.1,3.3),1),((-1.5,-.1,2.5),-1),((-.9,-.4,.65),-1),((1.4,-.5,.75),1)):
        tube([(x,y-.1,z),(x+s*.35,y-.5,z-.3),(x+s*.2,y-.9,z-.55)],[.24,.15,.12],sk)
        for k in(-1,0,1): tube([(x+s*.2,y-.9,z-.55),(x+s*.2+k*.17,y-1.12,z-.52),(x+s*.2+k*.24,y-1.2,z-.78)],[.08,.06,.008],g)
    ball((.75,-1.5,2.35),.42,mat("#ffc04a",emit=2.2)); glow((.75,-1.9,2.4),140,"#ffb84d",.3)
    for i in range(7): a=i*.9; tube([(.75+.4*math.cos(a),-1.4,2.35+.4*math.sin(a)),(.75+.6*math.cos(a+.3),-1.35,2.5+.65*math.sin(a+.3)),(.75+.65*math.cos(a+.7),-1.3,2.75+.8*math.sin(a+.7))],[.1,.06,.005],mat("#ff6a1a",emit=2.2),res=3)
    cm=mat("#8f8ae0",rough=1,sss=.5)
    for i,(x,y,z,s) in enumerate(((-1.8,1.2,5.6,.9),(1.9,1.5,5.9,.8),(-2.1,-1.2,.2,.9),(2.0,-1.4,-.1,1.0),(0,-1.8,-.45,1.1),(-2.4,1,3.6,.7))): cloud(x,y,z,s,cm,i)
    motes(30)
def snake():
    meadow("#a7cf6a",((0,"#f2f3cf"),(.5,"#e7f2d0"),(1,"#b8e2d4")),120)
    sk=glaze("#58b368",vary=.3,vscale=4); be=glaze("#f6efb4")
    p=[]; 
    for i in range(46): t=i/45; a=t*6.283*2.6; r=1.75-1.0*t; p.append((math.cos(a)*r,math.sin(a)*r*.8+.6,.42+t*1.7))
    p+=[(.5,-.1,2.7),(.75,.1,3.4),(.35,.1,4.1),(0,-.2,4.45)]; tube([(-2.4,.4,.1),(-.4,-1.1,.12),(1.0,-.9,.2)]+p[2:],[.05,.28]+[.42]*8+[.36,.3],sk,res=8)
    fuse([ball((0,-.35,4.6),(.72,.75,.5)),ball((0,-.85,4.45),(.5,.45,.32))],sk,.04,6); eyes(.5,-.75,4.85,.17); 
    for s in(-1,1): ball((s*.13,-1.29,4.55),.03,mat("#23402a")); ball((s*.62,-.82,4.45),(.13,.07,.09),mat("#ff9d92",sss=.4))
    tube([(0,-1.25,4.32),(0,-1.65,4.25),(-.14,-1.95,4.35)],[.035,.03,.008],mat("#e5383b")); tube([(0,-1.62,4.25),(.14,-1.95,4.33)],[.03,.008],mat("#e5383b"),smooth=False)
    for i in range(24):
        q=p[int(i*1.9)]; a=math.atan2(q[1]-.6,q[0]); ball((q[0]*1.0+math.cos(a)*.34,q[1]+math.sin(a)*.34,q[2]+.12),(.15,.15,.12),glaze("#f4d35c"),seg=16)
    daisies(40)
    for s in(-1,1):
        for k in range(5): petal(1.8,.35,mat("#5fae4f",sss=.3),.5,.5).matrix_world=Matrix.Translation((s*2.4,1.6+.3*k,0))@Euler((math.radians(60-8*k),0,math.radians(-s*30*k+s*50))).to_matrix().to_4x4()
def horse():
    sky([(0,"#fbe6c4"),(.45,"#fff2d9"),(1,"#8fc6ea")],"#fff3df",.85); day(1050); view(dof=.45)
    ground(mat("#c9d06a",vary=.25),0,.12); grass(260,(-3,3),(-1.5,7),0,(.2,.6),mat("#b7c24e",sss=.2))
    for x,y,h,w,c in((-5,20,5.5,7,"#a7c3d8"),(4,24,7,8,"#93b5d1"),(0,34,8,11,"#c2d6e6")): peak(x,y,h,w,mat(c,rough=1),x,snow=(mat("#fff"),.68))
    c=clay("#b5652f",vary=.12); d=mat("#3b2018",rough=.7)
    fuse([ball((.25,.3,2.3),(1.35,.74,.85)),ball((-.7,.25,2.45),(.78,.7,.92)),ball((1.15,.3,2.4),(.8,.72,.86)),tube([(-.8,.2,2.7),(-1.25,.1,3.6),(-1.15,0,4.4)],[.62,.42,.36]),ball((-1.25,-.05,4.55),(.48,.42,.48)),tube([(-1.35,-.1,4.5),(-1.75,-.35,4.0),(-1.95,-.5,3.7)],[.38,.27]),
      tube([(-.95,-.05,2.2),(-1.35,-.15,1.5),(-.95,-.2,.75),(-1.2,-.2,.2)],[.3,.17,.14]),tube([(-.6,.6,2.2),(-.5,.6,1.2),(-.5,.6,.2)],[.28,.15,.14]),tube([(1.3,-.05,2.2),(1.45,-.1,1.4),(1.25,-.1,.8),(1.5,-.1,.2)],[.36,.18,.14]),tube([(1.4,.6,2.2),(1.75,.6,1.4),(1.6,.6,.8),(1.95,.6,.25)],[.34,.18,.14]),lathe([(.13,0),(.09,.25),(.01,.45)],None,(-1.35,-.2,4.9),(0,-8,0)),lathe([(.13,0),(.09,.25),(.01,.45)],None,(-1.02,.1,4.95),(0,8,0))],c,.045,8)
    for x,y,z in((-1.2,-.2,.12),(-.5,.6,.12),(1.5,-.1,.12),(1.95,.6,.17)): cyl((x,y,z),.19,.24,d,r2=.15,seg=24)
    ball((-1.55,-.45,4.5),(.1,.07,.13),glaze(EYE)); ball((-1.59,-.52,4.55),.03,mat("#fff",emit=3)); slab([(-.08,0),(.08,0),(.05,.7),(-.05,.7)],.05,mat("#fff"),(-1.72,-.38,3.95),(-20,25,30))
    for i in range(60):
        t=R.random(); p=Vector((-1.12+.42*t,.1+R.uniform(-.2,.15),4.95-1.95*t)); tube([tuple(p),(p.x+.5,p.y-.15,p.z+.1),(p.x+.85+R.uniform(0,.35),p.y-.2,p.z-.4+R.uniform(-.3,.3))],[.14,.11,.005],d,res=3)
    for i in range(9): tube([(-1.2,-.05,4.95),(-1.45,-.35,4.95+R.uniform(-.1,.1)),(-1.5+R.uniform(-.15,.15),-.45,4.5+R.uniform(-.1,.1))],[.1,.07,.005],d,res=3)
    for i in range(18): tube([(1.75,.3,2.75),(2.35,.25+R.uniform(-.2,.2),3.0+R.uniform(-.1,.2)),(2.75+R.uniform(-.2,.2),.2+R.uniform(-.3,.3),1.9+R.uniform(-.5,.5))],[.09,.1,.005],d,res=3)
def goat():
    meadow("#b4d874",((0,"#fdf0d6"),(.5,"#fef3df"),(1,"#9fd4ef"))); w=mat("#fffaf0",rough=1,sss=.5)
    f=clay("#f0d2b4")
    for i in range(150):
        a=i*2.39996; z=1-2*(i+.5)/150; r=math.sqrt(1-z*z); ball((math.cos(a)*r*1.45,math.sin(a)*r*1.1+.6,1.75+z*1.25),R.uniform(.3,.42),w,seg=14)
    for i in range(38): a=i*2.4; z=.15+.85*(i/38); r=math.sqrt(1-z*z); ball((math.cos(a)*r*1.0,math.sin(a)*r*.75-.15,3.75+z*.75),R.uniform(.25,.34),w,seg=14)
    fuse([ball((0,-.55,3.45),(.92,.72,.95)),ball((0,-1.05,3.1),(.55,.42,.42)),ball((-1.2,-.35,3.55),(.45,.16,.24),rot=(0,-25,0)),ball((1.2,-.35,3.55),(.45,.16,.24),rot=(0,25,0))],f,.045,8)
    eyes(.44,-1.18,3.65,.15); ball((0,-1.47,3.2),(.13,.07,.09),glaze("#c9776b")); 
    for s in(-1,1):
        tube([(s*.55,-.2,4.35),(s*1.0,-.1,4.85),(s*1.65,-.2,4.65),(s*1.75,-.45,4.0),(s*1.35,-.6,3.9)],[.24,.22,.17,.1,.03],glaze("#c99a5e",vary=.3,vscale=9)); ball((s*.62,-1.02,3.3),(.15,.07,.1),mat("#ff9d92",sss=.4)); tube([(s*.6,-.4,.9),(s*.6,-.55,.1)],.24,f,smooth=False); ball((s*.6,-.62,.08),(.26,.3,.14),mat("#5b4034"))
    daisies(50); ball((0,-1.2,2.3),.2,gold()); tube([(-.75,-.95,2.6),(0,-1.15,2.42),(.75,-.95,2.6)],.06,mat("#d8362a"))
def peach(loc,s=1,leaf=True):
    with made() as g:
        fuse([ball((-.18,0,0),(.62,.62,.66)),ball((.18,0,0),(.62,.62,.66)),lathe([(.3,0),(.14,.2),(.01,.36)],None,(0,0,.52))],mat("#ffc9a0",rough=.6,sss=.5,grad=None,color2="#ff7f8a",vscale=1.1),.045,6)
        if leaf:
            for r in(-50,50): p=petal(.8,.2,mat("#5fae45",sss=.3),.3,.5); p.location=(0,-.1,-.5); p.rotation_euler=rad(20,0,r)
    return g.place(loc,(0,0,0),s)
def monkey():
    sky([(0,"#e3f2c9"),(.5,"#fdf1cf"),(1,"#b9e2c6")],"#fff5e0",.85); day(1000); view(dof=.45); ground(mat("#a9cf6d",vary=.25),0,.1); grass(140,(-3,3),(-1.5,5),0,(.2,.5))
    bk=mat("#7d5638",vary=.3,bump=.5); tube([(-3.4,1.4,5.6),(-1,1.6,5.9),(1.2,1.5,5.65),(3.4,1.6,6.2)],[.28,.18],bk); tube([(2.7,2,-.2),(2.5,2.1,3),(2.9,2,6.5)],[.45,.3],bk)
    lf=petal(1,.24,mat("#69b14a",sss=.3),.25,.5)
    for _ in range(90): copy(lf,(R.uniform(-3,3),R.uniform(.7,2.2),R.uniform(5.2,6.6)),(R.uniform(-60,40),R.uniform(-40,40),R.uniform(0,360)),R.uniform(.4,.75))
    lf.hide_render=True
    critter("#9a6237","#f7d7b2","none",None,(.42,.3,.3),"#f7d7b2",nose="#7a4632",tail=False,nw=.1,eye=.17)
    for s in(-1,1): b=ball((s*1.42,.05,3.45),(.4,.18,.45)); fur(b,"#9a6237",.07,900,10); b=ball((s*1.44,-.1,3.43),(.25,.1,.3)); fur(b,"#f7c9a8",.04,500,9); b=ball((s*.4,-.86,3.5),(.46,.26,.42)); fur(b,"#f7d7b2",.045,1400,10)
    eyes(.42,-1.17,3.52,.16); t=fuse([tube([(.8,1.3,.4),(2.0,1.0,.5),(2.3,.8,1.6),(1.6,.7,2.3),(1.5,.6,1.7)],[.14,.11])],None); fur(t,"#9a6237",.07,1500,11)
    peach((0,-1.35,1.45),.85); 
    for x,y,z,s in((-2.05,.6,4.75,.62),(2.0,.4,4.7,.55),(-1.9,-1.2,.42,.62),(1.85,-1.1,.38,.55)): peach((x,y,z),s)
def rooster():
    sky([(0,"#ffd9a3"),(.45,"#ffe9c0"),(1,"#9fd2ee")],"#fff1da",.85); day(1050); view(dof=.45); ground(mat("#c5cf6c",vary=.25),0,.1); grass(180,(-3,3),(-1.5,6),0,(.2,.5)); ball((0,30,7),4.2,mat("#fff0b8",emit=1.6))
    w=mat("#f7ead6",rough=.7,sss=.3); h=mat("#e08a3c",rough=.6,sss=.2); r=glaze("#e5322d")
    b=fuse([ball((.15,.3,1.9),(1.15,.9,1.0)),ball((-.45,.1,2.4),(.8,.75,.85)),tube([(-.4,.1,2.6),(-.55,-.05,3.5),(-.5,-.1,4.1)],[.62,.46,.4]),ball((-.52,-.15,4.25),(.5,.46,.48))],w,.045,8)
    fe=petal(1,.16,h,.2,.5)
    for i in range(110): a=R.uniform(0,6.28); z=R.uniform(2.75,3.9); rr=.42+(3.9-z)*.42; copy(fe,(-.5+math.cos(a)*rr*.9,-.02+math.sin(a)*rr*.85,z),(-75+R.uniform(-8,8),0,math.degrees(a)-90),.75)
    fe.hide_render=True
    cs=["#1f7a5c","#174f73","#2c9a6b","#7a2230","#e0a02c","#173a52"]
    for i in range(15): a=math.radians(20+i*9); L=1.6+.9*math.sin(i*.45); o=tube([(1.0,.35+(i%3-1)*.12,2.2),(1.35+.5*math.cos(a),.35,2.6+L*.75*math.sin(a)+.4),(1.75+.75*math.cos(a)+.2,.3+(i%3-1)*.15,2.6+L*math.sin(a)*.8+.1),(2.2+.4*math.cos(a),.3,2.0+L*math.sin(a)*.65)],[.08,.2,.16,.01],glaze(cs[i%6],rough=.3,metal=.3),res=4); 
    wg=petal(1.5,.5,glaze("#c4562a"),.2,.5); wg.location=(-.15,-.62,2.45); wg.rotation_euler=rad(10,75,-60); 
    for k in range(5): o=petal(1.2-.1*k,.2,glaze(cs[(k*2)%6]),.12,.5); o.location=(-.25+.1*k,-.72,2.2-.16*k); o.rotation_euler=rad(5,70,-75+k*4)
    for i in range(5): ball((-.95+.24*i,-.12,4.75+.16*math.sin(i*.8+.5)),(.2,.11,.32-.02*abs(i-2)),r)
    for s in(0,.18): ball((-.78+s,-.5,3.72),(.13,.1,.27),r)
    lathe([(.17,0),(.11,.2),(.01,.45)],glaze("#f5b42e"),(-.88,-.35,4.2),(0,-100,20)); ball((-.7,-.56,4.4),(.1,.06,.12),glaze(EYE)); ball((-.73,-.62,4.45),.03,mat("#fff",emit=3)); 
    for x in(-.1,.5):
        tube([(x,.2,1.1),(x,.1,.15)],.07,glaze("#f5a92e"),smooth=False)
        for a in(-35,0,35,180): tube([(x,.1,.1),(x-.38*math.cos(math.radians(a)),.1-.38*math.sin(math.radians(a))-.05,.05)],[.06,.02],glaze("#f5a92e"),smooth=False)
def dog():
    meadow("#b6d977",((0,"#fdeccb"),(.5,"#fff2da"),(1,"#9dd2ee")),160)
    critter("#e89445","#fff6ea","point","#fbe0cc",(.42,.32,.32),"#fff6ea",nose="#231512",tail=False,nw=.17,n=1.1)
    for s in(-1,1): b=ball((s*.5,-.9,3.95),(.16,.1,.1)); fur(b,"#fff6ea",.05,500,9); b=ball((s*.95,-.6,2.95),(.42,.4,.42)); fur(b,"#fff6ea",.08,1500,11)
    t=fuse([torus((1.35,1.0,2.3),.45,.3,None,(90,0,30),arc=300)],None); fur(t,"#f2b172",.12,2200,12)
    ball((0,-1.31,2.73),(.16,.1,.17),mat("#ff7f86",rough=.35,coat=.6)); torus((0,-.1,2.45),.98,.09,mat("#d8322a",rough=.5)); ball((0,-1.1,2.3),.2,gold()); daisies(40)
def pig():
    meadow("#bcdc82",((0,"#fde7e4"),(.5,"#fff0e2"),(1,"#a5d8ee")),160)
    p="#f7a9ad"; m=clay(p,sss=.4)
    fuse([ball((0,.7,1.4),(1.35,1.1,1.35)),ball((0,.3,1.9),(1.15,.9,.95))]+[ball((s*1.0,-.3,.4),(.42,.6,.4)) for s in(-1,1)]+[tube([(s*.7,-.3,1.7),(s*.62,-.7,.8),(s*.55,-.8,.3)],[.33,.28]) for s in(-1,1)],m,.05,10)
    fuse([ball((0,-.1,3.35),(1.42,1.1,1.18)),ball((-.7,-.5,2.95),(.6,.55,.5)),ball((.7,-.5,2.95),(.6,.55,.5))]+[slab([(-.45,0),(.45,0),(.1,.85),(-.1,.85)],.18,None,(s*.95,-.15,4.0),(-28,s*24,0),1.05,.06,True) for s in(-1,1)],m,.05,8)
    cyl((0,-1.2,3.15),.48,.42,clay("#f58f98",sss=.4),(90,0,0),bevel=.1); 
    for s in(-1,1): ball((s*.17,-1.42,3.17),(.09,.05,.14),mat("#c95a68")); ball((s*.55,-.85,.13),(.27,.2,.15),mat("#b9646c")); ball((s*1.02,-.85,3.05),(.19,.08,.12),mat("#ff7f90",sss=.4))
    eyes(.62,-1.06,3.62,.15); tube([(0,-1.15,2.72),(0,-1.18,2.66)],.02,mat("#c95a68"),smooth=False); tube([(-.25,-1.12,2.72),(0,-1.2,2.6),(.25,-1.12,2.72)],.025,mat("#b84a58"))
    torus((0,.0,2.35),1.03,.08,mat("#d8322a")); ball((0,-1.1,2.2),.21,gold()); daisies(46); 
    for x,y in((-1.9,-1.4),(-1.5,-1.75),(1.8,-1.5)): coin((x,y,.35),.36,(75,0,R.uniform(-30,30)))
