from kit import *
from kit import _obj
import kit
from myths import ribbon,beast
from zodiac import peach
from nature2 import flame
FAM="myths"; ORDER="gourd bajie ninetails zhuque qinglong nezha".split()
def put(p,base,d,l,w=1,up="Z"): o=copy(p,base,None,(l*w,l,l)); o.rotation_mode="QUATERNION"; o.rotation_quaternion=Vector(d).to_track_quat("Y",up); return o
def gourd():
    sky([(0,"#e3f0d2"),(.5,"#f6faea"),(1,"#b3dcd6")],"#fafdf2",.9); day(1050); view(dof=.45,pitch=8,cz=2.85); ground(mat("#b5d98a",vary=.2),0,.08); mist(9,1.6,4,"#f4faec",.8); [peak(x,y,h,w,mat(c,rough=1),x+5,1.1,.3) for x,y,h,w,c in((-4,18,5,6,"#b9dcc4"),(4,20,6,7,"#a5cfc0"))]; k=mat("#e8932a",rough=.16,coat=1,sss=.25,color2="#f5b84a",vscale=1.1); g=gold()
    lathe([(.01,.0),(.9,.05),(1.5,.55),(1.6,1.2),(1.2,1.85),(.62,2.2),(.6,2.42),(.92,2.8),(1.0,3.25),(.72,3.7),(.3,3.95),(.17,4.15)],k,(0,.4,.3)); torus((0,.4,2.62),.63,.09,mat("#d8322a",rough=.5)); cyl((0,.4,4.55),.17,.28,mat("#7a4a2a")); ball((0,.4,4.72),(.21,.21,.12),mat("#8a5a34"))
    [torus((d*.24,-.36,2.62),.23,.06,mat("#d8322a",rough=.5),(90,0,0)) for d in(-1,1)]; [tube([(0,-.4,2.6),(d*.16,-.55,2.1),(d*.26,-.78,1.55)],.05,mat("#d8322a",rough=.5)) for d in(-1,1)]; ball((0,-1.22,1.5),(.55,.09,.55),mat("#c8261f",rough=.35,coat=.6),(-6,0,0)); torus((0,-1.25,1.5),.54,.035,g,(84,0,0)); text("仙",(0,-1.33,1.5),.46,g,(86,0,0),.02)
    w=mat("#ffffff",rough=1,sss=.6,emit=.1); [kit.cloud(x,y,z,s,mat(c,rough=1,sss=.6,emit=.08),i) for i,(x,y,z,s,c) in enumerate(((.35,.4,5.2,.42,"#fff"),(-.15,.5,5.75,.65,"#ffe9f2"),(.7,.6,6.35,.95,"#e9f0ff")))]; sprinkle(ball((0,0,0),1,mat("#fff6c0",emit=4),seg=8),34,(-1.8,1.8),(-1,1),(3.8,6.6),(.02,.05))
    st=mat("#6f9a4c"); tube([(-2.9,.9,5.9),(-2.2,.7,6.4),(-1.4,.7,6.0),(-1.0,.6,6.35)],.05,st); lf=mat("#5fa84a",rough=.5,sss=.3,vary=.2)
    for x,z,r in((-2.5,6.0,40),(-1.9,6.2,-20),(-1.3,5.9,60),(-2.7,5.2,10)): [ (lambda o:(setattr(o,"location",(x,.5,z)),setattr(o,"rotation_euler",rad(70,0,r+a))))(petal(.75,.34,lf,.1,.7)) for a in(-40,0,40)]
    for x,z,s in((-2.35,4.75,.42),(-1.5,5.0,.33)): tube([(x,.6,z+1.4*s+.2),(x,.6,6.1)],.025,st,smooth=False); lathe([(.01,.0),(.9,.05),(1.5,.55),(1.6,1.2),(1.2,1.85),(.62,2.2),(.6,2.42),(.92,2.8),(1.0,3.25),(.72,3.7),(.2,4.0)],glaze("#a5c84a"),(x,.6,z-.8*s),scale=s*.55)
    for x,y,s in((-1.75,-1.2,.3),(1.8,-1.3,.34),(1.35,-1.75,.24)): cyl((x,y,s*.5),.18*s*1.6,s*1.1,mat("#fff3dc")); lathe([(.01,1.0),(.6,.75),(1.0,.2),(.95,.02),(.3,.1)],mat("#c9402f",rough=.4,coat=.4),(x,y,s*.9),scale=s*1.05); [ball((x+math.cos(a)*.6*s,y-.55*s,s*(1.45+.2*math.sin(a))),.1*s,mat("#fff6ea"),seg=12) for a in(.4,1.6,2.7)]
    grass(120,(-3,3),(-1.6,4),0,(.18,.4)); kit.petals(16,"#fff")
def bajie():
    sky([(0,"#ffe3c4"),(.5,"#fff4e2"),(1,"#a5cfee")],"#fff7ec",.88); day(1050); view(dof=.45,pitch=7,cz=2.8); ground(mat("#b9d482",vary=.25),0,.1); grass(170,(-3,3),(-1.6,6),0,(.18,.42)); mist(11,1.3,3.4,"#fff6e6",.85); [peak(x,y,h,w,mat(c,rough=1),x+5,1.1,.3) for x,y,h,w,c in((-4,18,5,6,"#c9d6b0"),(4,20,6,7,"#b5cbb0"))]
    k=mat("#f7b3a8",rough=.5,sss=.4); d_=mat("#ef8f8a",rough=.4,sss=.4); rb=mat("#3d5f7a",rough=.7); rd=mat("#4a3a34",rough=.7); g=gold()
    lathe([(.01,.25),(1.35,.25),(1.45,.5),(1.55,1.1),(1.5,1.6),(1.1,2.2),(.6,2.55)],rb,(0,.4,0),flutes=12,fdepth=.02); ball((0,-.35,1.55),(1.05,.95,.95),k); ball((0,-1.29,1.45),(.07,.04,.08),d_); [ball((d*.7,-.1,.18),(.42,.62,.24),rd) for d in(-1,1)]; torus((0,.3,.95),1.5,.1,mat("#d8a63a",rough=.5)); [tube([(d*1.0,-.25,2.45),(d*.75,-1.0,1.9),(d*.95,-.9,1.0)],.12,rb) for d in(-1,1)]
    n=[ball((math.cos(a)*.62,.1+math.sin(a)*.62*.8-.25,2.62-.18*max(0,-math.sin(a))),.13,mat("#8a4a2a",rough=.3,coat=.7),seg=16) for a in [i*.4488 for i in range(14)]]
    fuse([ball((0,-.02,3.55),(1.08,.92,.95)),ball((-.55,-.4,3.2),(.55,.5,.45)),ball((.55,-.4,3.2),(.55,.5,.45)),ball((0,-.35,2.85),(.6,.5,.3))],k,.05,8); sn=fuse([cyl((0,-1.1,3.35),.42,.5,rot=(90,0,0),bevel=.1)],d_,.035,5); [ball((d*.15,-1.36,3.37),(.08,.05,.12),mat("#a84a4a")) for d in(-1,1)]
    [fuse([ball((d*1.15,-.1,3.75),(.62,.16,.4),rot=(0,d*38,0)),ball((d*1.5,-.2,3.3),(.36,.13,.42),rot=(0,d*10,0))],k,.04,5) for d in(-1,1)]; [ball((d*1.2,-.24,3.7),(.4,.08,.24),d_,(0,d*38,0)) for d in(-1,1)]
    [ (ball((d*.42,-.86,3.78),(.13,.08,.16),glaze(EYE)),ball((d*.42-.04,-.94,3.84),.04,mat("#fff",emit=3)),ball((d*.72,-.72,3.45),(.17,.08,.11),mat("#ff8f8a")),tube([(d*.24,-.86,4.08),(d*.44,-.86,4.14),(d*.62,-.76,4.05)],[.02,.05,.015],rd)) for d in(-1,1)]; tube([(-.28,-1.0,2.98),(0,-1.08,2.88),(.28,-1.0,2.98)],.03,mat("#a84a4a"))
    lathe([(.98,0),(1.02,.12),(.85,.55),(.45,.85),(.01,.95)],rd,(0,.05,4.05)); torus((0,.05,4.14),1.0,.07,g); ball((0,-.98,4.2),(.13,.07,.15),mat("#3fae94",rough=.1,coat=1))
    fuse([tube([(-1.1,.1,2.3),(-1.75,-.35,1.9),(-1.65,-.85,2.4)],[.36,.27])],rb,.05,5); ball((-1.62,-.95,2.55),.27,k); fuse([tube([(1.1,.1,2.3),(1.6,-.3,1.75),(1.15,-1.0,1.75)],[.36,.27])],rb,.05,5); ball((1.02,-1.15,1.8),.26,k)
    wd=mat("#7a4a2a",rough=.4,coat=.3); mt=mat("#c9d2da",metal=1,rough=.25); tube([(-1.62,-1.05,.05),(-1.62,-1.05,5.2)],.075,wd,smooth=False); box((-1.62,-1.05,5.25),(1.75,.24,.26),g,bevel=.05); [lathe([(.075,0),(.055,.4),(.005,.72)],mt,(-1.62-.72+.18*i,-1.1,5.18),(145,0,0)) for i in range(9)]; [cyl((-1.62,-1.05,z),.11,.12,g) for z in(4.95,1.0,.15)]
    peach((1.0,-1.35,2.15),.5); [peach((x,y,.02),.42) for x,y in((1.75,-1.35),(1.3,-1.85),(-.55,-1.75))]
def ninetails():
    sky([(0,"#ffd9d0"),(.5,"#fdeceb"),(1,"#b9b6ea")],"#fff3f2",.86); day(950); view(dof=.45,pitch=7,cz=2.85); ground(mat("#e6d9ec",rough=.85,vary=.1,sss=.3),0,.1); ball((.0,24,7.0),3.0,mat("#fff4dc",emit=1.05)); mist(11,1.4,3.6,"#fdeeee",.7)
    c="#fff6f0"; critter(c,"#ffffff","point","#ff9fae",(.38,.32,.3),"#ffffff",nose="#4a2a30",tail=False,n=1.15,eye=.0001,fl=.1,nosez=3.1); 
    for d in(-1,1):
        ball((d*.54,-1.06,3.5),(.22,.12,.13),glaze("#ff8a3a",emit=.4),(0,-d*18,0)); ball((d*.53,-1.15,3.5),(.07,.05,.12),glaze(EYE)); ball((d*.49,-1.19,3.55),.03,mat("#fff",emit=4)); tube([(d*.3,-1.12,3.43),(d*.55,-1.14,3.64),(d*.85,-.98,3.74)],[.02,.04,.005],mat("#d8405a")); [tube([(d*1.0,-.86,3.0+.16*k),(d*1.3,-.62,2.95+.24*k)],[.045,.005],mat("#e8506a"),smooth=False) for k in range(3)]
        b=ball((d*.82,-.02,4.86),(.14,.12,.2)); fur(b,"#ff7f8f",.06,500,9)
    flower((0,-1.08,3.98),.17,mat("#ff5a78",emit=.2),mat("#ffd24a"),5,(75,0,0),8)
    for i in range(9):
        a=math.radians(168-19.5*i); L=2.6+.35*math.sin(math.pi*i/8); X,Z=0,1.3; ex,ez=math.cos(a),math.sin(a); p=[(ex*.5,1.1+.08*(i%2),Z+.2),(ex*L*.5-.25*ez,1.35+.1*(i%2),Z+ez*L*.55),(ex*L*.88-.1*ez,1.4+.12*(i%2),Z+ez*L*.95),(ex*L*1.02+.25*ez*(1 if ex<0 else -1)*-1,1.3,Z+ez*L*1.28)]
        sp=spline(p,8); n=len(sp); bod=[ball(q,.2+.34*math.sin(math.pi*min(1,(j/(n-1))*.92+.04))**1.1) for j,q in enumerate(sp) if j%2==0 and j<n*.8]; t=fuse(bod,None,.06,5); fur(t,c,.13,1700,11); tp=fuse([ball(q,.12+.36*math.sin(math.pi*min(1,(j/(n-1))*.92+.04))**1.1) for j,q in enumerate(sp) if j%2==0 and j>=n*.68],None,.06,5); fur(tp,"#ff8a6a",.13,1100,11)
    torus((0,-.1,2.42),.95,.07,mat("#d8322a")); ball((0,-1.05,2.28),.17,glaze("#6fd0c0",emit=.5)); 
    [ (flame(x,y,z,s,("#8f7fff","#b9a5ff","#fff"),i)) for i,(x,y,z,s) in enumerate(((-2.1,-1.0,3.3,.24),(2.15,-1.0,2.6,.26),(-1.9,-1.4,.9,.22),(1.95,-1.4,5.2,.2)))]; kit.petals(46,"#ffa8bb"); [kit.cloud(x,y,z,s,mat("#fff2f4",rough=1,sss=.5),i) for i,(x,y,z,s) in enumerate(((-2.0,-1.0,.0,.9),(2.0,-1.1,-.05,.95)))]
def zhuque():
    sky([(0,"#3a0a18"),(.5,"#6a1226"),(1,"#1c0818")],"#c86a5a",.35); night(850,"#ffe0c0",1400,"#ff8a3a"); view(dof=.5,pitch=5,cz=2.85); stars(50,"#ffd9a0"); C=[mat("#e2281c",rough=.3,coat=.6,sss=.2,emit=.18),mat("#ff6a1f",rough=.3,coat=.6,sss=.2,emit=.3),mat("#ffb52a",rough=.3,coat=.5,emit=.6)]; g=gold(); X=0
    fuse([ball((0,0,2.75),(.6,.6,.85)),ball((0,.1,2.15),(.45,.45,.5)),tube([(0,-.1,3.2),(-.18,-.25,3.8),(.05,-.4,4.3),(.0,-.5,4.6)],[.5,.32,.26,.26]),ball((0,-.55,4.7),(.36,.36,.33))],C[0],.04,8); ft=[petal(1,.36,c,.2,.7) for c in C]; fl=petal(1,.12,C[2],.2,.45)
    for s in(-1,1):
        for row,(L,n,c,y) in enumerate(((2.9,13,0,.55),(2.15,11,1,.35),(1.4,9,2,.15))):
            for i in range(n): t=i/(n-1); a=math.radians(88-118*t); l=L*(1-.3*t); b=(s*(.3+.7*(1-t)*.5),y-.02*i,3.0+.5*(1-t)); put(ft[c],b,(s*math.cos(a),.1,math.sin(a)),l,.42); 
            if row==0: [put(fl,(s*(.4+math.cos(math.radians(88-118*i/12))*2.5*(1-.3*i/12)),.5,3.2+math.sin(math.radians(88-118*i/12))*2.5*(1-.3*i/12)),(s*math.cos(math.radians(96-118*i/12)),.1,math.sin(math.radians(96-118*i/12))+.3),.8,.8) for i in range(13)]
    for i in range(90): t=R.random(); z=2.1+2.0*t; a=R.uniform(-2.7,-.4); rr=.6*(1-t)**.5+.26; put(ft[[0,1,2][min(2,int((1-t)*2.4+R.random()*.8))]],(math.cos(a)*rr-.1*t,-.05-.35*t+math.sin(a)*rr*.95,z),(math.cos(a)*.3,math.sin(a)*.3,-1),.3,.8)
    lathe([(.13,0),(.09,.18),(.005,.42)],g,(0,-.84,4.66),(105,0,0)); [ (ball((d*.2,-.82,4.78),.075,glaze("#ffe08a",emit=1.0)),ball((d*.2,-.885,4.78),(.035,.02,.055),glaze(EYE))) for d in(-1,1)]; [ (tube([(d*.12*k,-.45,4.95),(d*.3*k,-.35,5.4+.1*k),(d*.5*k,-.3,5.65+.12*k)],[.05,.03],g,res=2),flame(d*.5*k,-.3,5.55+.12*k,.13,("#ff5a1f","#ffb52a","#fff0a0"),k)) for d in(-1,1) for k in(0,1) if not(k==0 and d==1)]
    for k in range(5):
        x=(k-2)*.5; pts=[(.0,.2,2.0),(x*.6,.3,1.3),(x*1.5,.1,.55),(x*2.2,-.3,.0+.3*abs(x))]; sp=spline(pts,9); tube(pts,[.06,.03],g,res=2)
        for i in range(3,len(sp)-1):
            for s in(-1,1): put(ft[(0,1,0,1,0)[k]],sp[i],(Vector(sp[i+1])-Vector(sp[i])).normalized()+Vector((s*.6,-.05,.05)),.42+.35*i/len(sp),.42)
        e=sp[-1]; flame(e[0],e[1]-.1,e[2]-.15,.3,("#ff5a1f","#ffb52a","#fff0a0"),k)
    for p in ft+[fl]: p.hide_render=True
    torus((0,3,3.4),2.55,.04,mat("#ffb04a",emit=2.0),(90,0,0),seg=90); [kit.cloud(x,y,z,s,mat("#8a2438",rough=1,sss=.5),i) for i,(x,y,z,s) in enumerate(((-2.0,-1.0,.0,1.0),(2.0,-1.1,-.05,1.1),(-2.5,2.5,1.9,.8),(2.6,2.6,1.6,.8)))]; motes(60,"#ff9a3a",10)
def qinglong():
    sky([(0,"#08282e"),(.5,"#0f4a55"),(1,"#08182e")],"#5ab0b0",.35); night(800,"#d0fff6",1250,"#9fffd0"); view(dof=.5,pitch=6,cz=2.85); stars(60,"#d6fff2"); ball((1.3,26,7.4),1.7,mat("#f0fff2",emit=1.6)); sk=mat("#1f9a8a",rough=.22,coat=1,sss=.15,color2="#157a86",vscale=2.2,emit=.05); be=mat("#d9f2a0",rough=.3,coat=.5,emit=.1); g=gold("#e6cf6a")
    pts=[(.05,-.6,4.2),(1.25,.2,4.75),(2.0,.9,3.7),(1.0,1.3,2.6),(-.9,.9,2.5),(-2.1,.4,1.8),(-1.5,-.3,.8),(.2,-.5,.75),(1.7,-.2,1.2),(2.3,.4,2.1),(1.9,.7,2.6)]; sp,rr=serpent(pts,.46,sk,be,g,mane="#7ff0c0"); dragonhead((-.25,-.85,4.15),1.12,sk,g,(4,0,-12),mane="#5fe0b0",jaw=14,belly="#d9f2a0")
    def claw(p,a,s=1): 
        fuse([tube([p,(p[0]+.4*a*s,p[1]-.35,p[2]-.25),(p[0]+.75*a*s,p[1]-.5,p[2]+.05)],[.2*s,.14*s])],sk,.035,4); q=(p[0]+.8*a*s,p[1]-.55,p[2]+.08); [tube([q,(q[0]+.22*s*math.cos(b)*a,q[1]-.12,q[2]+.22*s*math.sin(b)),(q[0]+.4*s*math.cos(b)*a,q[1]-.05,q[2]+.3*s*math.sin(b)-.08)],[.07*s,.05*s,.005],g,res=3) for b in(-.6,.1,.8,1.5)]
    claw((1.5,.7,2.9),1); claw((-1.5,.5,2.1),-1); claw((-.7,-.5,.75),1,.9); ball((1.95,-.9,3.1),.0001,g)
    pe=ball((-1.75,-1.2,3.0),.38,mat("#e8fff0",rough=.05,coat=1,emit=1.4)); glow((-1.75,-1.7,3.0),40,"#b0ffe0",.2); torus((-1.75,-1.2,3.0),.55,.02,mat("#b0ffe0",emit=3),(70,20,0))
    cm=mat("#4fa8a8",rough=1,sss=.5); [kit.cloud(x,y,z,s,cm,i) for i,(x,y,z,s) in enumerate(((-1.9,-1.3,.0,1.1),(1.8,-1.4,-.1,1.15),(0,-1.8,-.35,1.0),(-2.4,2,5.4,.9),(2.5,2.4,5.6,.8),(2.6,-.6,4.3,.5)))]; [tube([(x,2+i*.3,6.6),(x-.12,2+i*.3,5.9),(x+.1,2+i*.3,5.7),(x-.1,2+i*.3,4.9)],[.035,.03,.004],mat("#d6fff2",emit=4),smooth=False) for i,x in enumerate((-1.6,-1.2))]; motes(46,"#a0ffd8",8)
def nezha():
    sky([(0,"#fff0c4"),(.5,"#ffdf98"),(1,"#f0a84a")],"#ffeac4",.88); lamp((-6,-8,10),1150,"#fff3da",3); lamp((6,8,8),1300,"#ffcf88",4); face_light(160); view(dof=.5,pitch=5,cz=2.85); g=gold(); ball((0,26,6.0),3.1,mat("#fffbe0",emit=1.3)); red=mat("#e2281c",rough=.45,coat=.4,sss=.2); sk=mat("#ffd9bd",rough=.55,sss=.5,emit=.16); hm=mat("#1c1512",rough=.4,coat=.3)
    [(fuse([tube([(d*.3,0,1.85),(d*.42,-.15,1.3),(d*.42,-.05,.98)],[.24,.19])],sk,.04,4),ball((d*.42,-.16,.9),(.2,.3,.14),sk),torus((d*.42,-.05,1.12),.2,.05,g)) for d in(-1,1)]
    for d in(-1,1): # wheels of wind and fire
        x,y,z=d*.75,-.1,.48; torus((x,y,z),.42,.09,g,(80,0,d*24)); [tube([(x,y,z),(x+.4*math.cos(a)*math.cos(math.radians(24)),y+d*.4*math.cos(a)*math.sin(math.radians(24)),z+.4*math.sin(a))],.03,g,smooth=False) for a in [i*.7854 for i in range(8)]]; [tube([(x+d*.0+.45*math.cos(a),y+.02,z+.45*math.sin(a)),(x+.68*math.cos(a-.35),y+.05,z+.68*math.sin(a-.35)),(x+.95*math.cos(a-.75),y+.05,z+.95*math.sin(a-.75))],[.12,.1,.005],mat(["#ff6a1f","#ffb02e"][i%2],emit=.9,rough=.5),res=3) for i,a in enumerate([j*.6283 for j in range(10)])]
    lathe([(.01,0),(.78,.0),(.7,.25),(.5,.6),(.48,1.0),(.36,1.35),(.2,1.45)],red,(0,0,1.6),flutes=9,fdepth=.06); [slab([(.0,.1),(.34,-.0),(.28,-.42),(0,-.62),(-.28,-.42),(-.34,0)],.05,mat("#7fc06a",sss=.3),(x,y,1.95),(14,0,r),bevel=.015,round_=True) for x,y,r in((0,-.62,0),(-.45,-.45,-35),(.45,-.45,35))]; torus((0,0,2.18),.52,.08,g); slab([(-.34,.75),(.34,.75),(.22,.1),(0,-.05),(-.22,.1)],.05,mat("#ffd24a",rough=.5),(0,-.47,2.3),(-6,0,0),bevel=.02,round_=True)
    fuse([tube([(-.42,0,2.85),(-.95,-.2,2.75),(-1.2,-.5,3.25)],[.17,.13])],sk,.035,4); ball((-1.23,-.56,3.38),.16,sk); fuse([tube([(.42,0,2.85),(.95,-.25,2.45),(1.2,-.6,2.7)],[.17,.13])],sk,.035,4); ball((1.25,-.68,2.78),.16,sk); [torus(p,.16,.045,g,r) for p,r in(((-1.12,-.42,3.05),(20,30,0)),((1.1,-.5,2.6),(60,40,0)))]
    A,B=Vector((-2.1,-.7,1.3)),Vector((-.55,-.55,5.3)); tube([tuple(A),tuple(B)],.055,mat("#a82018",coat=.5),smooth=False); q=(B-A).normalized(); e=B+q*.05; ang=math.degrees(math.atan2(q.x,q.z)); lathe([(.05,0),(.17,.18),(.1,.5),(.005,.95)],mat("#e6eef4",metal=1,rough=.15),tuple(e),(0,ang,0),seg=4,smooth=False); ball(tuple(e),.11,g); [tube([tuple(e-q*.1),(e.x+R.uniform(-.15,.1),e.y-.15,e.z-.35),(e.x+R.uniform(-.25,.2),e.y-.12,e.z-.7)],.016,mat("#e2281c"),res=1) for _ in range(20)]
    torus((1.42,-.85,3.0),.52,.09,g,(78,0,-20)); [ball((1.42+.52*math.cos(a),-.85,3.0+.52*math.sin(a)),.05,red,seg=10) for a in [i*.785 for i in range(8)]]
    ribbon([(-.4,.3,3.0),(-1.3,.6,3.7),(-2.2,.6,3.1),(-2.8,.4,3.8),(-2.4,.3,4.8)],"#ff4a2a",.2,.25); ribbon([(.4,.3,3.0),(1.3,.6,3.6),(2.1,.6,4.6),(1.5,.4,5.5),(2.4,.3,6.2)],"#ff4a2a",.2,.25); ribbon([(.6,.4,2.3),(1.5,.5,1.8),(2.2,.3,2.3),(2.8,.2,1.6)],"#ff4a2a",.18,.25)
    Z=3.72; ball((0,-.05,Z),(.78,.73,.75),sk); [ball((d*.78,0,Z-.06),(.12,.1,.17),sk) for d in(-1,1)]
    for d in(-1,1): ball((d*.28,-.7,Z+.03),(.1,.07,.13),glaze(EYE)); ball((d*.28-.03,-.765,Z+.08),.032,mat("#fff",emit=3)); ball((d*.48,-.6,Z-.17),(.13,.06,.08),mat("#ff9a8c",sss=.4)); tube([(d*.14,-.75,Z+.2),(d*.3,-.73,Z+.29),(d*.46,-.65,Z+.25)],[.02,.035,.01],hm,res=2)
    tube([(-.12,-.75,Z-.2),(0,-.78,Z-.25),(.14,-.74,Z-.17)],.02,mat("#c04a42"),res=2); ball((0,-.77,Z+.36),(.05,.03,.09),mat("#e2281c",emit=.4))
    h=ball((0,.09,Z+.13),(.83,.78,.73),hm); bm=bmesh.new(); bm.from_mesh(h.data); bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,-.32,.12),plane_no=(0,-.75,-.66),clear_outer=True); bm.to_mesh(h.data); bm.free(); m_=h.modifiers.new("s","SOLIDIFY"); m_.thickness=.08; m_.offset=1
    [ (ball((d*.62,.05,Z+.72),.32,hm),torus((d*.52,.05,Z+.52),.2,.06,red,(0,d*38,0)),[tube([(d*.55,.0,Z+.5),(d*(.95+.08*k),-.1,Z+.3),(d*(1.05+.1*k),-.05,Z-.15)],[.05,.05,.005],red,res=2) for k in range(3)]) for d in(-1,1)]; [slab([(-.09,.0),(.09,0),(.03,-.24),(-.05,-.2)],.04,hm,(x,-.72+.1*abs(x),Z+.52),(-24,0,0),bevel=.01) for x in(-.22,-.05,.12,.28)]; flower((0,-.45,Z+.78),.22,mat("#ff9dc0",sss=.4),g,8,(50,0,0),30,.3,2)
    cm=mat("#fff4da",rough=.9,sss=.5); [kit.cloud(x,y,z,s,cm,i) for i,(x,y,z,s) in enumerate(((0,.6,-.75,1.6),(-2.1,-.7,-.3,.95),(2.1,-.8,-.3,1.0),(-2.4,3,5.6,.7),(2.5,3,1.9,.8)))]; motes(48,"#fff0a8",5)
