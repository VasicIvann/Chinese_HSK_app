from kit import *
from kit import _obj
import kit
from idioms import field,cub,koi,horse
from places import tree
FAM="idioms"; ORDER="chickendog drawncake stolenbell movemountain ridetiger dragongate".split()
def hen(loc,rot,s,c="#fff3dc",wing=0,c2="#e8a05a"):
    with made() as g:
        m=mat(c,rough=.7,sss=.35); w=mat(c2,rough=.6,sss=.3); r=glaze("#e5322d"); y=glaze("#f5a92e")
        fuse([ball((.1,0,.95),(.85,.62,.65)),ball((-.35,-.02,1.35),(.5,.48,.55)),ball((-.5,-.05,1.95),(.4,.37,.4)),tube([(.6,0,1.2),(1.05,0,1.6),(1.2,0,1.95)],[.35,.12])],m,.045,7)
        for d in(-1,1):
            for i in range(7):
                a=math.radians((-25+i*14) if not wing else (15+i*16)); p=petal(1.0 if wing else .7,.2,w if i%2 else m,.15,.5); p.location=(-.1+.06*i,d*.5,1.15); p.rotation_mode="QUATERNION"; p.rotation_quaternion=Vector((.75*math.cos(a)*(.5 if wing else 1),d*(.95 if wing else .25),math.sin(a))).to_track_quat("Y","Z")
            ball((-.68,d*.27,2.05),.075,glaze(EYE)); ball((-.72,d*.32,2.09),.022,mat("#fff",emit=3)); tube([(.05,d*.22,.45),(-.02,d*.22,.05)],.045,y,smooth=False); [tube([(-.02,d*.22,.05),(-.02-.2*math.cos(a),d*.22+.2*math.sin(a),.03)],[.035,.01],y,smooth=False) for a in(-.6,0,.6)]
        lathe([(.12,0),(.07,.15),(.005,.32)],y,(-.86,-.05,1.95),(0,-95,0)); [ball((-.62+.17*i,-.05,2.36+.05*math.sin(i*1.5)),(.13,.07,.17),r) for i in range(3)]; ball((-.85,-.05,1.72),(.08,.06,.14),r)
        [ (lambda p:(setattr(p,"location",(1.05,0,1.75)),setattr(p,"rotation_mode","QUATERNION"),setattr(p,"rotation_quaternion",Vector((.6*math.cos(a),R.uniform(-.2,.2),math.sin(a)+.3)).to_track_quat("Y","Z"))))(petal(.75,.17,w,.2,.5)) for a in(.2,.7,1.2,1.7)]
    return g.place(loc,rot,s)
def pup(loc,rot,s,c="#e89445",tilt=0):
    with made() as g:
        m=clay(c,vary=.06); w=clay("#fff6ea")
        fuse([ball((.45,0,1.15),(.95,.52,.52)),ball((-.35,0,1.25),(.55,.5,.55)),ball((-.75,0,1.95),(.62,.6,.56)),tube([(1.25,0,1.4),(1.65,0,1.9),(1.45,0,2.3)],[.2,.12])]+[tube([(-.45,d*.28,1.0),(-.95,d*.3,.65),(-1.35,d*.3,.8)],[.2,.15]) for d in(-1,1)]+[tube([(1.1,d*.3,1.0),(1.45,d*.3,.55),(1.75,d*.3,.25)],[.24,.15]) for d in(-1,1)],m,.045,7)
        ball((-1.2,0,1.82),(.32,.34,.26),w); ball((-1.5,0,1.95),(.1,.13,.09),glaze("#231512")); ball((-1.3,0,1.55),(.16,.12,.1),mat("#ff7f86",rough=.35,coat=.6)); ball((-.4,-.0,.95),(.5,.42,.35),w)
        for d in(-1,1): ball((-1.15,d*.33,2.12),(.08,.09,.12),glaze(EYE)); ball((-1.2,d*.4,2.17),.03,mat("#fff",emit=3)); fuse([ball((-.55,d*.5,2.45),(.17,.12,.34),rot=(d*24,0,0))],m,.03,3)
        torus((-.55,0,1.55),.46,.07,mat("#d8322a"),(0,55,0)); ball((-.85,0,1.25),.12,gold())
    return g.place(loc,rot,s)
def chickendog():
    field("#d9c98a",((0,"#ffe9cc"),(.5,"#fff6e6"),(1,"#9fd3ee")),70); fw=mat("#b9814a",vary=.2); [box((-3+.75*i,3.4,.75),(.22,.1,1.5),fw,bevel=.03) for i in range(9)]; [box((0,3.35,z),(7,.07,.14),fw,bevel=.02) for z in(.45,1.05)]; tree(-2.3,5.5,0,1.7); tree(2.5,5.8,0,1.8,"#a5c85c")
    pup((.55,-.15,1.05),(0,-16,14),1.15); hen((-.9,.5,3.3),(8,-24,16),.95,wing=1); hen((1.3,1.0,4.3),(0,-10,195),.75,"#e8a05a",1,"#a8502a"); hen((-1.75,-.9,1.0),(0,18,-20),.72,"#8a5a3a",1,"#d9a05a")
    f=[petal(1,.2,mat(c,sss=.4),.3,.5) for c in("#fff6e6","#e8a05a","#c9703a")]; [copy(R.choice(f),(R.uniform(-2.6,2.6),R.uniform(-2,1.5),R.uniform(1,6.2)),[R.uniform(0,360) for _ in "xyz"],R.uniform(.22,.42)) for _ in range(46)]; [setattr(p,"hide_render",True) for p in f]
    dm=mat("#f0e2c0",rough=1,sss=.4); [kit.cloud(x,y,z,s,dm,i) for i,(x,y,z,s) in enumerate(((-1.6,-.6,.1,.75),(1.7,-.5,.12,.85),(.1,.6,.15,.8),(-2.4,1.2,.2,.7)))]
    with made() as b: lathe([(.55,0),(.62,.5),(.5,.55),(.01,.4)],mat("#c98a4a",vary=.3,vscale=9)); [ball((R.uniform(-.3,.3),R.uniform(-.3,.3),.52),(.14,.14,.18),mat("#fbe9d3",sss=.3)) for _ in range(5)]
    b.place((1.55,-1.7,.15),(0,58,-20),.7); [ball((x,y,.12),(.14,.12,.12),mat("#fbe9d3",sss=.3)) for x,y in((.7,-1.95),(.95,-1.6),(.45,-1.7))]
def drawncake():
    sky([(0,"#f3e2c2"),(.5,"#fbf2dc"),(1,"#e6cfa2")],"#fff5e4",.9); day(1000); view(dof=.45,pitch=12,cz=2.55,height=6.8); ground(mat("#d9a873",rough=.6,vary=.12,vscale=.6),0); [box((0,-3+i*1.1,.003),(60,.025,.01),mat("#b98050"),bevel=0) for i in range(-4,14)]; wd=mat("#8a4f2c",rough=.45,vary=.2)
    [tube([(x0,2.0,0),(x1,2.2,5.7)],.08,wd,smooth=False) for x0,x1 in((-.35,.35),(2.55,1.85))]; tube([(1.1,3.4,0),(1.1,2.3,5.7)],.08,wd,smooth=False); box((1.1,1.9,1.55),(2.9,.35,.14),wd,bevel=.03); box((1.1,1.95,3.35),(2.75,.08,3.4),mat("#fffaf0",rough=.9),(-3,0,0),bevel=.01)
    k=mat("#2a1a14",rough=.7); o=mat("#f0a94a",rough=.8); pc=(1.1,1.86,3.3); cyl(pc,.98,.02,o,(87,0,0),bevel=0); torus((1.1,1.84,3.3),1.0,.045,k,(87,0,0)); [ball((1.1+math.cos(a)*r,1.83,3.3+math.sin(a)*r),(.075,.015,.045),mat("#fffbe8"),(0,R.uniform(0,180),0),seg=10) for a,r in((R.uniform(0,6.28),.85*math.sqrt(R.random())) for _ in range(34))]; [tube([(.65+.42*i,1.84,4.55),(.55+.42*i,1.84,4.8),(.72+.42*i,1.84,5.0)],[.01,.035,.01],k,res=2) for i in range(3)]
    def smock(): torus((0,.02,2.98),.0001,.0001,k)
    person((-.95,-.1,0),1.02,"#5f8fb8","#fff",style="bun",arms=((-.85,1.35,-.55),(1.3,2.35,.2)),rot=(0,0,16)); tube([(.42,.35,2.35),(.72,1.3,2.75)],.035,mat("#c9a35c"),smooth=False); lathe([(.05,0),(.08,.1),(.01,.32)],mat("#e8893a"),(.72,1.3,2.75),(-66,0,-16))
    # the empty bowl, and what he dreams of
    from food import bowl,sticks; bowl(-1.75,-1.75,.55,"#fdfaf2","#2f63bd",h=.5); sticks(.55,-2.0,.08,(0,0,10),L=1.9); w=mat("#ffffff",rough=.9,sss=.4,emit=.2); kit.cloud(-1.35,.8,5.35,1.05,w,4); [ball(p,r,w) for p,r in(((-.75,.6,4.55),.15),((-.85,.5,4.25),.09))]
    with made() as b: lathe([(.01,0),(.62,.0),(.74,.09),(.62,.2),(.01,.22)],mat("#e0913a",rough=.35,coat=.4,vary=.25,vscale=4)); [ball((math.cos(a)*r,math.sin(a)*r,.22),(.06,.04,.02),mat("#fffbe8"),seg=8) for a,r in((R.uniform(0,6.28),.55*math.sqrt(R.random())) for _ in range(30))]
    b.place((-1.35,-.1,5.35),(66,0,0),.85); [tube([(-2.1+.25*i,-.3,5.95),(-2.0+.25*i,-.3,6.15),(-2.1+.25*i,-.3,6.35)],[.01,.03,.005],mat("#e8a05a",emit=.3),res=2) for i in()]
    for x,c in((-.2,"#e23b2e"),(.15,"#f0a94a"),(.5,"#3f9a7a")): cyl((x,-1.3,.12),.16,.22,glaze("#fdfaf2"),bevel=.03); cyl((x,-1.3,.225),.13,.02,mat(c,rough=.3,coat=.5),bevel=0)
def stolenbell():
    field("#b9d47a",((0,"#fdeed2"),(.5,"#fff7e8"),(1,"#9fcfea")),150); rf=mat("#5f7fa8",rough=.4,coat=.3); rg=mat("#456390",rough=.4); red=mat("#c8402c",rough=.4,coat=.3); [cyl((d*1.95,1.4,2.3),.15,4.6,red) for d in(-1,1)]; box((0,1.4,4.45),(4.6,.24,.26),red,bevel=.03)
    with made() as g: roof(4.4,1.5,.75,rf,rg,0,.4,.36,rows=26)
    g.place((0,1.4,4.6)); [cyl((d*1.95,1.4,.12),.3,.25,mat("#d9d4c8")) for d in(-1,1)]
    b=mat("#c99a3f",metal=.85,rough=.3,vary=.2,vscale=2); X=.55; tube([(X,1.4,4.4),(X,1.4,3.9)],.06,mat("#7a4a2a"),smooth=False); torus((X,1.4,3.92),.2,.07,b,(90,0,0)); lathe([(1.15,0),(1.12,.12),(.98,.35),(.9,1.0),(.82,1.6),(.6,1.95),(.01,2.05)],b,(X,1.4,1.75)); [torus((X,1.4,1.75+z),r,.035,b) for z,r in((.2,1.08),(.75,.945),(1.45,.86))]; [ball((X+math.cos(a)*.9,1.4+math.sin(a)*.9,2.98+.24*j),.06,b,seg=12) for a in [i*.3927 for i in range(16)] for j in range(2)]; text("钟",(X,.42,2.62),.0001,b)
    w=mat("#ffffff",emit=.8,alpha=.8); [tube([(X+d*(1.35+.28*k)*math.cos(a),.9,2.6+(1.3+.28*k)*math.sin(a)) for a in(-.45,-.2,.05,.3,.55)],[.006,.05,.006],w) for d in(-1,1) for k in range(3)]
    def mask(): slab([(-.62,-.13),(.62,-.13),(.62,.13),(-.62,.13)],.0001,mat(EYE),(0,-.5,2.8),bevel=0)
    with made() as t:
        person((0,0,0),1.0,"#4a4f6a","#8a8fa8",style="none",arms=((-.9,2.8,-.1),(.9,2.8,-.1)),belt="#d8322a",extra=lambda:(lathe([(.69,-.12),(.72,.05),(.55,.4),(.01,.62)],mat("#4a4f6a",rough=.7),(0,.06,3.0)),torus((0,.06,2.98),.68,.07,mat("#d8322a",rough=.6)),[tube([(.6,.3,3.0),(1.0,.4,3.1+.15*k),(1.35,.4,2.9+.3*k)],[.08,.07,.01],mat("#d8322a",rough=.6),res=2) for k in(0,1)]))
    t.place((-1.15,-.45,0),(0,-7,10),.92); tube([(-.05,-.55,.2),(-.15,-.5,2.3)],.07,mat("#a8693a"),smooth=False); cyl((-.17,-.5,2.35),.26,.62,mat("#c98a4a",vary=.2),(0,82,0)); [tube([(-1.95+.12*k*d*0,-.95,4.0+.0),( -2.1,-.95,4.0)],.0001,b) for d in() for k in()]
    dr=mat("#bfe6f6",rough=.05,coat=1,emit=.2); [ball(p,(.05,.05,.08),dr,seg=12) for p in((-1.95,-.9,3.3),(-.45,-1.0,3.35))]
    with made() as c: critter("#8a8f98","#fff6ea","point","#fbd3c0",(.4,.3,.3),"#fff6ea",nose="#d8655a",n=.25,smooth_=True)
    c.place((1.95,-1.35,0),(0,0,-24),.3); [flower((R.uniform(-2.5,2.5),R.uniform(-1.9,-1.3),R.uniform(.15,.3)),.15,mat(R.choice(["#fff","#ffd0dc","#ffe28a"]),sss=.4),mat("#f7b52b"),6,(45,0,0),20) for _ in range(20)]
def movemountain():
    sky([(0,"#fde6c6"),(.5,"#fff4e0"),(1,"#93c6ea")],"#fff7ea",.88); day(1150); view(dof=.35,pitch=9,cz=2.8); ground(mat("#d3b47c",vary=.2),0,.12); 
    peak(-.8,9.5,6.6,4.6,mat("#8fae7a",color2="#a59a72",vscale=1.1,rough=1,bump=.4,bscale=5),4,1.15,.42,130); peak(4.6,14,6.6,5,mat("#a5bf9a",rough=1),9,1.15,.35); mist(6.3,1.0,2.4,"#fff2dc",.6); [kit.cloud(x,y,z,s,None,i) for i,(x,y,z,s) in enumerate(((-2.2,7,4.7,.9),(1.6,7.5,5.5,1.0),(-.4,16,7.8,1.3)))]
    rk=mat("#a59a8c",color2="#857a6c",vscale=1.5,rough=.9,bump=.5,bscale=6)
    def rock(x,y,z,s,k):
        o=ball((x,y,z),1,rk,seg=32); 
        for p in o.data.vertices: p.co*=1+.4*noise.noise(p.co*1.5+Vector((k*3.1,k,0)))
        o.scale=(s*1.2,s,s*.85)
    [rock(R.uniform(1.0,3.0),R.uniform(1.6,3.4),.25+.5*(i%3)*.6,R.uniform(.35,.6),i) for i in range(12)]; [rock(x,y,.12,s,i+20) for i,(x,y,s) in enumerate(((-2.3,-1.5,.26),(2.3,-1.7,.3),(.2,-2.0,.18),(-2.6,.6,.4)))]
    wd=mat("#8a5230",rough=.4,coat=.2); ir=mat("#8f98a2",metal=.9,rough=.35)
    person((-.75,-.25,0),1.0,"#b5763f","#f3e3c0",hair="#eeeae2",style="bun",arms=((-1.2,2.75,-.35),(.95,1.75,-.75)),beard="#f6f2ea",rot=(0,0,14)); tube([(.55,-1.05,1.45),(-2.35,-.55,3.35)],.06,wd,smooth=False); tube([(-2.05,-.6,4.0),(-2.36,-.6,3.38),(-2.6,-.62,2.65)],[.015,.1,.015],ir)
    person((1.35,-.1,0),.62,"#4f8fc9","#fff",style="twin",arms=((-1.0,1.5),(1.0,1.5))); [ (tube([(1.35+d*1.0,-.45,1.75),(1.35+d*1.0,-.45,.95)],.012,wd,smooth=False),lathe([(.2,0),(.34,.32),(.3,.33),(.01,.2)],mat("#c98a4a",vary=.3,vscale=9),(1.35+d*1.0,-.45,.5)),[rock(1.35+d*1.0+R.uniform(-.14,.14),-.45+R.uniform(-.1,.1),.9,.12,i+40+d) for i in range(4)]) for d in(-1,1)]; tube([(.2,-.42,1.72),(1.35,-.46,1.86),(2.5,-.42,1.72)],.04,wd)
    [ball((R.uniform(-2.6,2.6),R.uniform(-1.6,1),R.uniform(.05,.5)),R.uniform(.03,.07),rk,seg=8) for _ in range(30)]; grass(60,(-3,3),(-1.8,3),0,(.15,.35))
def ridetiger():
    sky([(0,"#16122e"),(.5,"#2f2450"),(1,"#0d1230")],"#8f8fd0",.36); night(900,"#dfe2ff",1300,"#ffb06a"); face_light(420,"#ffe0c8"); view(dof=.5,pitch=6,cz=2.85); stars(70); ball((1.3,26,7.3),1.9,mat("#fff4d0",emit=1.7)); gm=mat("#2c3f4a",vary=.4); ground(gm,0,.12); grass(200,(-3,3),(-1.5,5),0,(.2,.6),mat("#4c7a68",sss=.2)); [bamboo(x,y,7.5,r,.02,glaze("#4f8a55",vary=.3),9,i,mat("#3f8450",sss=.2)) for i,(x,y,r) in enumerate(((-2.6,2.6,.15),(2.6,2.8,.16),(-1.9,4.6,.13),(1.9,4.8,.13)))]
    with made() as g: critter("#f0932b","#fff6e8","round","#fbd7c0",n=1.0,eye=.0001,muz=(.46,.34,.36),nosez=3.2); k="#2a1712"; S=lambda p,r,n=500:(lambda t:fur(t,k,.05,n,10))(tube(p,r,None,res=3)); [S([(d*1.42,-.2,z),(d*(1.36-l*.4),-.7,z-.03),(d*(1.25-l*.9),-.97,z)],[.02,.09,.02]) for d in(-1,1) for z,l in((3.6,.5),(3.2,.55),(2.85,.42))]; [S([(d*1.15,.3,z),(d*1.0,-.35,z-.05),(d*.75,-.55,z)],[.02,.09,.02]) for d in(-1,1) for z in(2.1,1.6)]; [S([(-l,-.75-(4.42-z)*.6,z+.02),(0,-.83-(4.42-z)*.65,z-.02),(l,-.75-(4.42-z)*.6,z+.02)],[.03,.08,.03]) for z,l in((4.42,.34),(4.17,.28),(3.95,.2))]
    for q in g.objs: pass
    with made() as f:
        for d in(-1,1): ball((d*.52,-1.09,3.55),(.22,.12,.2),glaze("#ffd23d",emit=.6)); ball((d*.5,-1.19,3.54),(.08,.05,.14),glaze(EYE)); ball((d*.46,-1.23,3.62),.035,mat("#fff",emit=4)); tube([(d*.18,-1.14,3.72),(d*.5,-1.12,3.9),(d*.85,-.96,3.92)],[.04,.07,.02],mat("#2a1712"))
        ball((0,-1.24,2.68),(.34,.14,.2),mat("#7a1f1a",rough=.4)); [lathe([(.06,0),(.035,-.14),(.004,-.26)],mat("#fffdf0",coat=1),(d*.24,-1.33,2.85)) for d in(-1,1)]; [lathe([(.045,0),(.004,.16)],mat("#fffdf0",coat=1),(d*.2,-1.33,2.52)) for d in(-1,1)]
    for o in f.objs: pass
    group(g.objs+f.objs,(0,-.1,-.05),(0,0,-8),.86)
    person((.1,.65,3.45),.6,"#4f8fc9","#fff",style="none",arms=((-.75,.55,-.75),(.75,.55,-.75)),emit=.06,extra=lambda:[tube([(R.uniform(-.55,.55),R.uniform(-.2,.4),3.2),(R.uniform(-.7,.7),R.uniform(-.2,.4),3.75+R.uniform(0,.35))],[.11,.01],mat("#1c1512"),res=2) for _ in range(26)]+[ball((0,-.6,2.52),(.13,.06,.17),mat("#7a2a24")),ball((0,.1,2.95),(.69,.62,.6),mat("#1c1512",rough=.4))][:1])
    dr=mat("#bfe6f6",rough=.05,coat=1,emit=.6); [ball((.1+d*(.6+.14*k),.0,5.45+.18*k-.1),(.045,.045,.08),dr,(0,d*40,0),seg=12) for d in(-1,1) for k in range(2)]; w=mat("#ffffff",emit=1.0,alpha=.8); [tube([(d*(1.85+.2*k),-.4,1.0+.8*k),(d*(2.05+.2*k),-.4,1.3+.8*k),(d*(1.95+.2*k),-.4,1.7+.8*k)],[.005,.05,.005],w) for d in(-1,1) for k in range(4)]; motes(26,"#ffd98a",8)
def dragongate():
    sky([(0,"#fff0c4"),(.5,"#ffe19c"),(1,"#f0ab4e")],"#ffecc6",.88); lamp((-6,-8,10),1200,"#fff3da",3); lamp((6,8,8),1200,"#ffcf88",4); view(dof=.5,pitch=8,cz=2.85); ball((0,30,6.4),3.4,mat("#fffbe0",emit=1.25)); g=gold(); red=mat("#c8281c",rough=.35,coat=.5); rf=mat("#e8a02a",rough=.3,metal=.3,coat=.5); rg=mat("#b8741a",rough=.35,metal=.3); Y=3.4
    [cyl((x,Y,2.6),.17,5.2,red) for x in(-2.35,-1.25,1.25,2.35)]; [box((x,Y,z),(w,.24,.24),red,bevel=.03) for x,w,z in((0,2.7,4.7),(0,2.7,4.15),(-1.8,1.3,4.0),(1.8,1.3,4.0))]; box((0,Y-.12,4.42),(1.6,.08,.42),mat("#1f3f8a",rough=.4),bevel=.02); text("龙门",(0,Y-.18,4.42),.24,g,depth=.02)
    for x,z,w in((0,4.95,2.9),(-1.95,4.2,1.7),(1.95,4.2,1.7)):
        with made() as q: roof(w,1.0,.55,rf,rg,0,.32,.34,rows=int(w*9))
        q.place((x,Y,z))
    wt=mat("#ffe9b0",rough=.12,coat=1,sss=.3); fo=mat("#fffaf0",rough=.6,sss=.5,emit=.1)
    for i in range(46): x=-1.1+2.2*i/45; tube([(x,Y+.5,2.3),(x,Y-.1+.05*math.sin(i*1.7),2.2),(x*1.05,Y-.5,1.3),(x*1.15,Y-.75,.0)],[.05,.06+.02*math.sin(i*2.1)],wt if i%4 else fo,res=2)
    kit.water(color="#e0a848",waves=.4,scale=1.3,z=0); [ball((R.gauss(0,1.2),Y-1.0+R.gauss(0,.35),R.uniform(0,.35)),R.uniform(.07,.22),fo,seg=10) for _ in range(150)]
    with made() as c: koi((0,0,0),(0,0,0),1.42,"#ff6a1f","#ffc23a")
    c.place((.15,-.3,3.15),(0,58,24),1.05); [tube([(.05+math.cos(a)*.35,-.3+math.sin(a)*.3,.05),(.05+math.cos(a)*.8,-.3+math.sin(a)*.6,.9+R.uniform(0,.5)),(.05+math.cos(a)*1.25,-.3+math.sin(a)*.9,.35)],[.11,.08,.01],wt,res=3) for a in [i*.449 for i in range(14)]]; dr=ball((0,0,0),1,mat("#fff6d8",rough=.05,coat=1,emit=.4),seg=12); sprinkle(dr,70,(-1.8,1.9),(-1.4,.8),(.4,4.2),(.03,.09))
    koi((-1.8,-1.2,.35),(0,24,10),.55,"#ffffff","#ff5a2a"); koi((1.85,-1.4,.3),(0,28,160),.52,"#ffc23d","#ff7a2a"); fuse([],None) if False else None
    # what the carp is about to become
    w=mat("#fff0a8",emit=1.6,alpha=.65); sp,_=[(p) for p in (spline([(1.0,2.0,4.4),(2.1,2.2,5.2),(1.0,2.4,6.0),(-.6,2.3,5.8),(-1.9,2.2,6.3),(-2.6,2.2,5.6)],8),0)]; tube(sp,[.02,.09,.1,.08,.01],w); cm=mat("#fff5e0",rough=.95,sss=.5); [kit.cloud(x,y,z,s,cm,i) for i,(x,y,z,s) in enumerate(((-2.3,1.2,1.0,.8),(2.4,1.4,1.2,.8),(-2.5,6,6.0,.9),(2.6,6,6.3,.9)))]; motes(56,"#fff0a8",5)
