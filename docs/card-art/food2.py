from kit import *
from kit import _obj
from food import table,bowl,steam,sticks,dish,leafs,bun
FAM="food"; ORDER="springroll xiaolongbao mapo gongbao hongshaorou buddhajumps".split()
def onions(n,xr,yr,zr,c="#6cc04a",r=.075): [torus((R.uniform(*xr),R.uniform(*yr),R.uniform(*zr)),r,.028,mat(c,sss=.3),(R.uniform(-50,50),R.uniform(-50,50),0),seg=12) for _ in range(n)]
def sesame(n,f): s=ball((0,0,0),1,mat("#fff3d6"),seg=8); [copy(s,f(),(R.uniform(0,360),R.uniform(0,360),0),(.045,.028,.02)) for _ in range(n)]; s.hide_render=True
def springroll():
    table("#e6b98d"); dish(-.1,.55,2.35,"#fdfaf2","#d8452e"); c=mat("#e3a04a",rough=.42,coat=.45,sss=.25,color2="#c97b2c",vscale=3.2,bump=.25,bscale=14)
    def roll(x,y,z,r,open_=False,L=2.1):
        with made() as g:
            o=lathe([(.01,0),(.24,.02),(.31,.12),(.32,L*.5),(.31,L-.12),(.24,L-.02),(.01,L)],c); o.rotation_euler=rad(0,90,0); o.location=(-L/2,0,.3)
            tube([(-L/2+.1,-.2,.52),(0,-.27,.47),(L/2-.1,-.2,.52)],.02,mat("#c97b2c")); 
            if open_:
                cyl((L/2+.005,0,.3),.26,.03,mat("#fff0cf"),(0,90,0),bevel=0); [tube([(L/2-.05,R.uniform(-.17,.17),.3+R.uniform(-.17,.17)),(L/2+R.uniform(.1,.22),R.uniform(-.2,.2),.3+R.uniform(-.2,.2))],.035,mat(R.choice(["#ff8a3a","#7cc04e","#fff3d2","#f0c06a"]),sss=.3),smooth=False) for _ in range(26)]
        g.place((x,y,z),(0,0,r))
    for x,y,z,r,o in((-.75,-.1,.2,8,0),(-.55,.65,.2,3,0),(-.5,1.4,.2,-4,0),(-.6,.25,.72,12,0),(-.5,1.0,.72,-6,0),(-.55,.6,1.22,4,0)): roll(x+.45,y,z,r)
    roll(.9,-.85,.18,-28,True,1.7); onions(12,(-1.6,1.4),(-.7,-.3),(.25,.3)); dish(1.75,-1.9,.62); cyl((1.75,-1.9,.17),.45,.04,glaze("#d8391c",rough=.05),bevel=0); sticks(-1.0,-1.95,.1,(0,0,8),L=3); steam(-.1,.9,2.0,3,1.1)
    for i in range(5): o=petal(.9,.26,mat("#5fae45",sss=.3),.35,.5); o.location=(-2.1,.2,.25); o.rotation_euler=rad(20+i*8,0,40+i*28)
    flower((-2.0,.0,.45),.3,mat("#ff8a5c",sss=.3),mat("#ffd36a"),8,(15,0,0),30,.24,2)
def xiaolongbao():
    table("#cfe0d6",((0,"#cfe3da"),(.5,"#edf6f0"),(1,"#b8d8cf")),27,1.45,6.4,False); bw=mat("#dcae66",vary=.25,vscale=6,rough=.55); X,Y=0,.75
    torus((X,Y,.14),2.3,.14,mat("#b98545")); lathe([(2.22,0),(2.32,.45),(2.24,.85)],bw,(X,Y,.08)); torus((X,Y,.9),2.28,.11,mat("#b98545")); cyl((X,Y,.7),2.2,.06,mat("#f1d9a5",vary=.15))
    [box((-2.1+.3*i,Y,.74),(.05,2*math.sqrt(max(.02,2.1**2-(-2.1+.3*i)**2)),.03),mat("#cfa564"),bevel=0) for i in range(15)]; w=mat("#fff6e6",rough=.22,sss=.8,coat=.5)
    def soup(x,y,z,s):
        with made() as g:
            lathe([(.01,0),(.78,.0),(1.02,.2),(1.0,.45),(.72,.78),(.34,1.02),(.14,1.1),(.01,1.02)],w)
            for i in range(18): a=i/18*6.283; tube([(math.cos(a+q*.2)*r,math.sin(a+q*.2)*r,h) for q,(r,h) in enumerate(((.98,.5),(.74,.8),(.42,1.02),(.16,1.16)))],[.008,.05,.05,.035],w,res=3)
        g.place((x,y,z),(0,0,R.uniform(0,90)),s)
    for x,y in((0,Y),(-1.3,.3),(1.3,.3),(-1.2,1.65),(1.2,1.65),(0,2.25),(0,-.7)): cyl((x,y,.77),.72,.03,mat("#8fbf62",vary=.2),seg=32,bevel=0); soup(x,y,.79,.62)
    sp=glaze("#fdfaf2"); lathe([(.01,0),(.5,.06),(.72,.25),(.76,.36),(.7,.34),(.46,.13),(.01,.08)],sp,(1.15,-1.9,.16)).scale=(1,.8,1); tube([(1.8,-1.9,.42),(2.4,-1.75,.75),(2.8,-1.65,1.0)],[.13,.09],sp); soup(1.15,-1.9,.28,.5); onions(5,(.85,1.4),(-2.2,-1.7),(.34,.36),"#6cc04a",.05)
    dish(-1.6,-1.85,.65); cyl((-1.6,-1.85,.17),.47,.04,glaze("#4a1a10",rough=.05),bevel=0); [tube([(-1.75+.05*i,-1.95+.03*i,.21),(-1.55+.05*i,-1.75-.02*i,.24)],.022,mat("#ffe39a")) for i in range(7)]; steam(0,1.0,1.9,4,1.3)
def mapo():
    table("#f0c9a6",((0,"#f3cdb0"),(.5,"#fdeadb"),(1,"#f0b99a")),30,1.35,6.4); bowl(0,.45,2.25,"#26211f","#d8452e",h=1.15); cyl((0,.45,.95),2.02,.06,glaze("#c2260f",rough=.05,color2="#e2551c",vscale=2.5)); t=mat("#fff4dc",rough=.3,sss=.7,coat=.4)
    for _ in range(46):
        a=R.uniform(0,6.283); r=1.75*math.sqrt(R.random()); box((math.cos(a)*r,.45+math.sin(a)*r,1.02+.42*(1-r/1.9)+R.uniform(-.05,.12)),(.44,.44,.38),t,(R.uniform(-25,25),R.uniform(-25,25),R.uniform(0,90)),bevel=.07,seg=4)
    m=mat("#7a2c16",rough=.3,coat=.6,bump=.4,bscale=18); [ball((math.cos(a)*r,.45+math.sin(a)*r,1.2+.42*(1-r/1.9)),R.uniform(.07,.14),m,seg=10) for a,r in((R.uniform(0,6.28),1.6*math.sqrt(R.random())) for _ in range(70))]
    s=mat("#d42d12",rough=.04,coat=1,alpha=.93); [ball((math.cos(a)*r,.45+math.sin(a)*r,1.24+.4*(1-r/1.9)),(R.uniform(.15,.3),R.uniform(.12,.22),.05),s,seg=16) for a,r in((R.uniform(0,6.28),1.5*math.sqrt(R.random())) for _ in range(26))]
    for _ in range(60): a=R.uniform(0,6.28); r=1.5*math.sqrt(R.random()); torus((math.cos(a)*r,.45+math.sin(a)*r,1.38+.4*(1-r/1.9)),.08,.03,mat("#6cc04a",sss=.3),(R.uniform(-40,40),R.uniform(-40,40),0),seg=12)
    pe=mat("#8a3a2a",rough=.6); [ball((R.uniform(-2.6,-1.0),R.uniform(-2.2,-1.7),.07),.07,pe,seg=10) for _ in range(16)]
    def chili(x,y,r,s=1): tube([(x,y,.12),(x+.35*s*math.cos(r),y+.35*s*math.sin(r),.16),(x+.75*s*math.cos(r+.25),y+.75*s*math.sin(r+.25),.1)],[.1*s,.11*s,.015],glaze("#d8200f")); tube([(x,y,.12),(x-.15*math.cos(r),y-.15*math.sin(r),.2)],[.05,.025],mat("#5aa03c"))
    chili(.9,-2.0,.2,1.2); chili(1.3,-1.75,-.4,1.1); chili(-2.2,-1.6,.5); sticks(.2,-2.5,.1,(0,0,-3),"#7c2a1e",2.8); steam(0,.8,2.0,3,1.3)
def gongbao():
    table("#d7dcea",((0,"#cfd8ec"),(.5,"#eaf0fa"),(1,"#b9c8e6")),32,1.25,6.4,False); dish(0,.55,2.45,"#fdfdfd","#2f63bd"); torus((0,.55,.24),2.05,.02,glaze("#2f63bd")); c=mat("#c9702c",rough=.2,coat=.9,sss=.25,color2="#8f3f14",vscale=3)
    H=lambda r:.3+.95*max(0,1-(r/1.9)**2); ball((0,.55,.1),(1.75,1.75,1.1),c)
    for _ in range(64):
        a=R.uniform(0,6.283); r=1.7*math.sqrt(R.random()); o=box((math.cos(a)*r,.55+math.sin(a)*r,H(r)+R.uniform(-.08,.08)),(R.uniform(.34,.5),R.uniform(.3,.42),R.uniform(.26,.34)),c,(R.uniform(-40,40),R.uniform(-40,40),R.uniform(0,90)),bevel=.11,seg=4)
    n=mat("#f0d29a",rough=.35,coat=.4,sss=.2)
    for _ in range(46): a=R.uniform(0,6.283); r=1.85*math.sqrt(R.random()); ball((math.cos(a)*r,.55+math.sin(a)*r,H(r)+.2),(.17,.11,.11),n,(R.uniform(-30,30),R.uniform(-30,30),R.uniform(0,180)),seg=14)
    for _ in range(15): a=R.uniform(0,6.283); r=1.6*math.sqrt(R.random()); x,y,z=math.cos(a)*r,.55+math.sin(a)*r,H(r)+.24; b=R.uniform(0,6.28); tube([(x-.22*math.cos(b),y-.22*math.sin(b),z),(x,y,z+.08),(x+.26*math.cos(b),y+.26*math.sin(b),z)],[.07,.09,.02],glaze("#c4170c"),res=4)
    for _ in range(26): a=R.uniform(0,6.283); r=1.7*math.sqrt(R.random()); cyl((math.cos(a)*r,.55+math.sin(a)*r,H(r)+.2),.1,.2,mat(R.choice(["#7cc650","#c9e8a0","#5fae45"]),sss=.3),(R.uniform(50,90),0,R.uniform(0,180)),seg=16,bevel=.02)
    for x,y in((-1.9,-1.8),(-1.4,-2.05),(-2.25,-2.1)): ball((x,y,.1),(.17,.11,.1),n,(0,0,R.uniform(0,180)),seg=14)
    sticks(1.0,-1.95,.1,(0,0,12),"#2b4d94",3.2); steam(0,.9,1.8,3,1.2); leafs(6,(-1.0,.2),(-2.3,-1.9),.05)
def hongshaorou():
    sky([(0,"#260a10"),(.5,"#571722"),(1,"#1a0609")],"#9a5a4a",.35); night(1000,"#ffd9b0",950,"#ff9a4a"); view(dof=.45,pitch=27,cz=1.55,height=6.3); ground(glaze("#2b1015",vary=.3),0); bowl(0,.5,2.05,"#1f3b63","#f0b85a",h=1.15); cyl((0,.5,.85),1.85,.06,glaze("#5a1a0a",rough=.05))
    L=[("#b8451c",.17),("#ffd9a8",.15),("#a83a18",.12),("#ffe2ba",.13),("#8a2a12",.2)]
    def cube(x,y,z,r,s=.62):
        with made() as g:
            h=0
            for c,t in L: box((0,0,h+t/2),(1,1,t*1.25),mat(c,rough=.14,coat=1,sss=.45),bevel=.05,seg=4); h+=t
            ball((.1,-.05,h+.01),(.42,.38,.05),mat("#a02e10",rough=.03,coat=1,alpha=.9)); tube([(-.2,-.5,h-.02),(-.22,-.535,h*.55),(-.2,-.53,h*.3)],[.09,.07,.05],mat("#8f260c",rough=.04,coat=1))
        g.place((x,y,z),(R.uniform(-7,7),R.uniform(-7,7),r),s*1.25)
    for x,y,z,r in((-1.05,-.2,.88,14),(0,-.45,.9,-6),(1.05,-.15,.88,-18),(-1.15,.8,.9,-10),(1.15,.85,.9,22),(0,1.5,.9,5),(-.52,.25,1.5,24),(.52,.3,1.5,-14),(0,.95,1.52,8),(.02,.45,2.12,38)): cube(x,y,z,r)
    onions(26,(-.9,.9),(-.4,1.2),(2.2,2.35)); [onions(3,(x-.2,x+.2),(y-.2,y+.2),(z,z+.05)) for x,y,z in((-1.0,-.2,1.75),(1.0,-.2,1.75),(0,.3,2.95))]
    for x,y in((-2.0,-1.5),(1.9,-1.75)):
        for i in range(8): a=i*.785; tube([(x,y,.1),(x+math.cos(a)*.24,y+math.sin(a)*.24,.12),(x+math.cos(a)*.42,y+math.sin(a)*.42,.18)],[.06,.09,.01],mat("#7a3a1c",rough=.4,coat=.4)); ball((x+math.cos(a)*.24,y+math.sin(a)*.24,.2),.05,glaze("#c9742c"),seg=10)
    for i in range(6): o=petal(1.0,.26,mat("#4f9d45",sss=.3),.35,.5); o.location=(R.choice([-1,1])*1.9,.1+.2*i,1.05); o.rotation_euler=rad(35,0,R.uniform(0,360))
    sticks(0,-2.35,.1,(0,0,-6),"#c23a24",3.4); steam(.1,.9,2.9,3,1.1,"#ffd9b0"); motes(30,"#ffb84d",9)
def buddhajumps():
    sky([(0,"#fff0c6"),(.5,"#ffe19c"),(1,"#f2b654")],"#ffedc8",.9); lamp((-6,-8,10),1150,"#fff3da",3); lamp((6,8,8),1000,"#ffd08a",4); view(dof=.45,pitch=17,cz=2.05,height=6.6); ground(mat("#eec67a",rough=.5,vary=.1),0); g=gold(); k=glaze("#7a2c16",vary=.25,vscale=1.5)
    lathe([(1.1,0),(1.25,.1),(1.75,.75),(1.95,1.5),(1.75,2.2),(1.35,2.55),(1.3,2.72),(1.42,2.8),(1.3,2.82),(1.15,2.6)],k,(0,.9,0)); torus((0,.9,2.62),1.33,.06,g); torus((0,.9,.95),1.84,.045,g); torus((0,.9,2.1),1.8,.045,g); cyl((0,.9,2.66),1.26,.05,glaze("#e09a2e",rough=.04))
    [torus((d*1.85,.9,1.75),.3,.07,g,(90,0,0)) for d in(-1,1)]; ball((0,-1.0,1.5),(.62,.1,.62),mat("#c8321c",rough=.35,coat=.6)); torus((0,-1.03,1.5),.6,.045,g,(90,0,0)); text("福",(0,-1.12,1.5),.52,g,depth=.03)
    # what is inside, rising in a golden swirl
    ab=lambda p,s: (ball(p,(s,s*.75,s*.35),mat("#b98a52",rough=.35,coat=.6,vary=.3,vscale=5)),torus((p[0],p[1]-.02,p[2]+s*.18),s*.7,s*.09,mat("#7a5a34")))
    def shrimp(p,s,r): 
        with made() as q: pts=[(math.cos(a)*.5,0,math.sin(a)*.5) for a in [i*.62-.6 for i in range(7)]]; tube(pts,[.1,.2,.22,.19,.13,.05],mat("#ff8a5c",rough=.3,coat=.5,sss=.4)); [torus(pts[i],.2-.02*abs(i-2),.03,mat("#fff0e4"),(0,-i*35+60,90),seg=14) for i in range(1,5)]; [slab([(0,0),(.25,.12),(.28,-.02)],.03,mat("#ff6a3c"),(pts[-1][0],0,pts[-1][2]),(0,d*30,0)) for d in(-1,1)]
        q.place(p,(0,r,0),s)
    def mushroom(p,s): cyl((p[0],p[1],p[2]-.18*s),.13*s,.4*s,mat("#fff0d8")); ball(p,(.42*s,.42*s,.24*s),clay("#9a6238")); [tube([(p[0]-.22*s*math.cos(a),p[1]-.35*s-.02,p[2]+.05*s-.18*s*math.sin(a)*.4),(p[0]+.22*s*math.cos(a),p[1]-.36*s-.02,p[2]+.05*s+.18*s*math.sin(a)*.4)],.03*s,mat("#fff0d8"),smooth=False) for a in(.7,2.4)]
    ab((-1.0,.2,3.6),.5); ab((1.25,.3,4.35),.42); shrimp((.75,-.1,3.45),.8,20); shrimp((-1.4,.3,4.9),.7,-70); mushroom((-.1,.0,3.95),1.0); mushroom((1.8,.2,3.3),.8); mushroom((-2.0,.4,4.0),.7)
    e=glaze("#fff6e4"); [ball(p,(.27,.27,.32),e) for p in((-.45,.1,4.75),(.45,.2,5.1),(.1,.9,3.1),(-.55,.8,3.1))]; [flower(p,.3,mat("#ff9a5c",sss=.4),g,6,(60,0,0),20) for p in((1.5,.2,5.3),(-1.9,.2,5.7),(.2,.2,5.75))]
    w=mat("#fff3c4",emit=1.4,alpha=.8); [tube([(math.cos(a*.55+p)*(.5+.16*a),.7+math.sin(a*.55+p)*.8,2.8+.3*a) for a in range(12)],[.005,.05,.06,.004],w) for p in(0,2.1,4.2)]
    for d,c in((-1,"#fdf7e8"),(1,"#fdf7e8")): lathe([(.28,0),(.33,.08),(.62,.4),(.7,.62),(.64,.62),(.5,.35),(.01,.2)],glaze(c),(d*1.75,-1.65,0)); torus((d*1.75,-1.65,.62),.67,.03,g); cyl((d*1.75,-1.65,.5),.58,.04,glaze("#e09a2e",rough=.04),bevel=0); mushroom((d*1.75,-1.65,.62),.55); steam(d*1.75,-1.6,.8,1,.7)
    motes(46,"#fff0a8",5)
