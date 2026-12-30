from kit import *
from kit import _obj
from food import bowl,dish,steam
from nature import pine
FAM="places"; ORDER="hutong teahouse temple bridge yellowriver yangtze westlake bund terracotta forbiddencity guilin greatwall".split()
import kit
def tree(x,y,z,s,c="#7fb85a",t="#7a5538",n=36,sp=(1,.8,.7)):
    tube([(x,y,z),(x+.08*s,y,z+.9*s),(x-.05*s,y,z+1.7*s)],[.16*s,.08*s],mat(t)); m=mat(c,rough=.9,sss=.3,vary=.2)
    for _ in range(n): a=R.gauss(0,.42); b=R.gauss(0,.42); ball((x+a*sp[0]*s,y+b*sp[1]*s,z+(2.1+R.gauss(0,.33)*sp[2])*s),R.uniform(.2,.4)*s,m,seg=12)
def willow(x,y,s,c="#8fc060"):
    tube([(x,y,0),(x+.15*s,y,1.4*s),(x-.05*s,y,2.6*s)],[.22*s,.1*s],mat("#6f5340")); m=mat(c,sss=.3); 
    for i in range(70): a=R.uniform(0,6.28); r=R.uniform(.5,1.5)*s; tube([(x,y,2.6*s),(x+math.cos(a)*r*.7,y+math.sin(a)*r*.7,3.2*s),(x+math.cos(a)*r,y+math.sin(a)*r,2.2*s),(x+math.cos(a)*r*1.05,y+math.sin(a)*r,R.uniform(.5,1.3)*s)],[.03*s,.045*s,.05*s,.01*s],m,res=2)
def hutong():
    sky([(0,"#f8e4c8"),(.5,"#fdf0dc"),(1,"#a9d4ec")],"#fff4e3",.85); day(1050); view(dof=.4,pitch=8,cz=2.8); ground(mat("#d8cbb6",rough=.8,vary=.1),0)
    for y in range(16): box((0,-2+y*.9,.004),(3,.03,.01),mat("#b9aa94"),bevel=0)
    br=mat("#b3aca4",rough=.85,vary=.12,vscale=3); rf=mat("#6f747c",rough=.6); rd=mat("#6a6f77",rough=.6); red=mat("#c8372a",rough=.4,coat=.3)
    for d in(-1,1):
        for q,(y,h) in enumerate(((.2,2.6),(4.2,2.8),(8.4,2.6))):
            box((d*2.75,y,h/2),(1.6,3.9,h),br,bevel=.02)
            for i in range(9): box((d*1.945,y,.2+i*.28),(.01,3.9,.015),mat("#d8d2c8"),bevel=0)
            with made() as g: roof(3.9,2.1,.75,rf,rd,0,.25,.12,rows=22)
            g.place((d*2.75,y,h),(0,0,90)); kit.lantern((d*1.62,y-1.2,h-.62),.24,"#e8281a",.4)
        box((d*1.93,.3,.95),(.08,1.15,1.9),mat("#8c2a20",rough=.45,coat=.2),bevel=.02); box((d*1.92,.3,2.0),(.12,1.4,.18),red); [box((d*1.92,.3+k*.66,.95),(.12,.14,1.9),red) for k in(-1,1)]; [torus((d*1.86,.3+k*.12,1.0),.07,.015,gold(),(0,90,0)) for k in(-1,1)]
    with made() as g: hall(2.2,1.2,1.5,mat("#c9beb0"),rf,rd,red,door=mat("#a8362a"),rh=.7,cols=3)
    g.place((0,13,0)); tree(-1.3,10.5,0,2.0,"#8dc05c"); tree(1.6,11.5,0,2.2,"#a9cc62")
    k=mat("#2f6f8f",rough=.3,coat=.5); 
    with made() as b:
        for x in(-.62,.62): torus((x,0,.42),.4,.035,mat("#2a2624"),(90,0,0)); [tube([(x,0,.42),(x+.38*math.cos(a),0,.42+.38*math.sin(a))],.006,mat("#ccc",metal=1),smooth=False,res=1) for a in [i*.5236 for i in range(12)]]
        for p in ([(-.62,0,.42),(-.2,0,.95),(.42,0,.95),(.62,0,.42)],[(-.2,0,.95),(0,0,.4),(.42,0,.95)],[(-.62,0,.42),(0,0,.4)],[(-.28,0,1.1),(-.1,0,.65)],[(.42,0,.95),(.38,0,1.2)]): tube(p,.032,k,smooth=False)
        ball((-.3,0,1.13),(.18,.1,.05),mat("#3a2a20")); tube([(.2,0,1.25),(.38,0,1.22),(.36,0,1.15)],.025,mat("#ccc",metal=1,rough=.3)); box((.78,0,.95),(.34,.36,.28),mat("#c99a5e",vary=.3,vscale=9),bevel=.04); [flower((.78+R.uniform(-.14,.14),R.uniform(-.14,.1),1.15+R.uniform(0,.12)),.12,mat("#ff8fa6",sss=.3),mat("#ffd24a"),6,(R.uniform(20,80),0,0),15) for _ in range(8)]
    b.place((-.75,-1.0,0),(0,0,-26),1.15); 
    with made() as c: critter("#f2a552","#fff6ea","point","#fbd3c0",(.4,.3,.3),"#fff6ea",nose="#d8655a",n=.25,smooth_=True)
    c.place((1.15,-1.35,0),(0,0,-18),.27)
def teahouse():
    sky([(0,"#e6efd6"),(.5,"#f6f5e2"),(1,"#b0dbe0")],"#f9faee",.85); day(1050); view(dof=.45,pitch=11,cz=2.7); kit.water(color="#86c0ad",waves=.1,z=0); mist(9,1.2,3.4,"#f4f7e8",.8)
    [peak(x,y,h,w,mat(c,rough=1),x+5,1.1,.3) for x,y,h,w,c in((-4,18,5,6,"#b6d6bc"),(4,20,6,7,"#a5cbb4"))]; wd=mat("#a8643a",rough=.5,vary=.2); red=mat("#c8452e",rough=.4,coat=.3)
    [cyl((x,y,.2),.09,.9,mat("#7a4a2c"),seg=16) for x in(-1.5,-.5,.5,1.5) for y in(.4,2.6)]; box((0,1.5,.62),(3.9,3.2,.14),wd,bevel=.02)
    with made() as g: hall(3.1,2.2,1.35,mat("#f6e7c8"),mat("#5f8f78",rough=.45,coat=.2),mat("#477460",rough=.4),red,door=mat("#f0c98c",emit=.35),rh=.55,over=.45)
    g.place((0,1.6,.68))
    with made() as g: hall(2.0,1.4,.95,mat("#f6e7c8"),mat("#5f8f78",rough=.45,coat=.2),mat("#477460",rough=.4),red,door=mat("#f0c98c",emit=.35),rh=.75,over=.45,cols=3)
    g.place((0,1.6,2.55)); [kit.lantern((x,.1,1.65),.2,"#e8281a",.8) for x in(-1.7,-.6,.6,1.7)]; [tube([(x-.25,-.05,.72),(x-.25,-.05,1.02)],.03,red,smooth=False) for x in(-1.65,-.9,-.15,.65,1.4,2.15)]; [box((0,-.05,z),(3.85,.05,.05),red,bevel=.01) for z in(1.02,.86)]
    slab([(0,0),(.7,0),(.7,1.25),(0,1.25)],.03,mat("#c8372a"),(1.95,-.1,2.35),bevel=.005); text("茶",(2.3,-.14,2.98),.42,mat("#fff6dc"),depth=.01); tube([(1.95,-.1,3.8),(1.95,-.1,.6)],.03,mat("#7a4a2c"),smooth=False)
    willow(-2.6,1.2,1.7); lm=mat("#5da66a",rough=.5); [cyl((x,y,.03),r,.03,lm,seg=24,bevel=.01) for x,y,r in((-1.8,-1.4,.35),(-1.2,-1.8,.28),(1.5,-1.7,.38),(2.1,-1.1,.3),(.3,-2.1,.25))]; [flower((x,y,.12),.3,mat("#ff9dbb",sss=.4),mat("#ffd24a"),8,(0,0,0),40,.3,2) for x,y in((-1.55,-1.5),(1.8,-1.4))]; petals(18)
    for d in(-1,1): pass
def temple():
    sky([(0,"#fde5cf"),(.5,"#fff2df"),(1,"#a9cfee")],"#fff5e8",.85); day(1050); view(dof=.45,pitch=9,cz=2.85); ground(mat("#c9cf9a",rough=.9,vary=.15),0,.05); mist(10,1.4,3.6,"#fff1de",.85); [peak(x,y,h,w,mat(c,rough=1),x+7,1.1,.3,z=-.5) for x,y,h,w,c in((-4.5,18,6,6,"#bcd2cf"),(4.5,20,7,7,"#a9c6cb"))]
    red=mat("#c8402c",rough=.45,coat=.2); rf=mat("#d99a2b",rough=.4,coat=.3); rg=mat("#b87a1c",rough=.4); st=mat("#ddd6c8",rough=.8); z=.0
    for i in range(6): box((0,.3+.28*i,.08+.14*i),(2.0,.4,.16),st,bevel=.01)
    box((0,3.0,.42),(4.6,2.6,.84),st,bevel=.03); z=.84
    for w,h,rh in((3.3,1.05,.36),(2.65,.8,.34),(2.1,.72,.32),(1.6,.64,.62)):
        with made() as g: hall(w,w*.8,h,mat("#e8c9a0"),rf,rg,red,door=mat("#8c3324"),rh=rh,over=.42,lift=.38,cols=4 if w>2 else 3)
        g.place((0,3.0,z)); [ (tube([(d*(w/2+.42),3.0-w*.4-.42,z+h+.33),(d*(w/2+.42),3.0-w*.4-.42,z+h+.15)],.01,gold()),ball((d*(w/2+.42),3.0-w*.4-.42,z+h+.1),.06,gold(),seg=12)) for d in(-1,1)]; z+=h+rh*.62
    lathe([(.16,0),(.2,.1),(.08,.25),(.14,.4),(.03,.75)],gold(),(0,3.0,z+.2)); 
    lathe([(.5,.3),(.62,.45),(.7,.8),(.78,.85),(.6,.85),(.55,.5)],mat("#8a6a3a",metal=.7,rough=.4),(0,-1.0,0)); [tube([(math.cos(a)*.42,-1+math.sin(a)*.42,.5),(math.cos(a)*.55,-1+math.sin(a)*.55,0)],.07,mat("#8a6a3a",metal=.7,rough=.4),smooth=False) for a in(.5,2.6,4.7)]; [tube([(x,-1.0,.8),(x*1.1,-1,1.35)],.014,mat("#c8372a"),smooth=False) for x in(-.2,0,.2)]; steam(0,-1,1.35,2,.9); 
    for d in(-1,1): tree(d*2.35,1.6,0,1.55,"#e8923f" if d>0 else "#d9b23f"); tree(d*2.6,4.5,0,1.9,"#8fb85c")
    p=petal(1,.5,mat("#f0a03c",sss=.3),.3,.6); sprinkle(p,46,(-2.8,2.8),(-3,4),(.05,6),(.08,.16))
def bridge():
    sky([(0,"#e0efe8"),(.5,"#f6f8ee"),(1,"#a5d3ee")],"#f8fbf6",.85); day(1050); view(dof=.45,pitch=10,cz=2.5); kit.water(color="#7fbfb8",waves=.08,z=0); st=mat("#e6e0d2",rough=.7,vary=.1,vscale=4); mist(12,1.4,3.6,"#f4f8ee",.8); [peak(x,y,h,w,mat(c,rough=1),x+2,1.1,.3) for x,y,h,w,c in((-4,20,4.6,6,"#b9d8c8"),(4.5,22,5.6,7,"#a6ccc0"))]
    H=2.15; W=3.35; Z=lambda x:.35+H*math.cos(x/W*math.pi/2)**1.25 if abs(x)<W else .35
    pts=[(x,Z(x)) for x in [-W+2*W*i/50 for i in range(51)]]; r=1.55; arch=[(r*math.cos(math.pi*i/30)*1.02,r*math.sin(math.pi*i/30)) for i in range(31)]
    slab(pts+[(W,-.2),(r*1.02,-.2)]+arch+[(-r*1.02,-.2),(-W,-.2)],1.5,st,(0,1.0,0),bevel=.02); [slab([(math.cos(a)*r*1.03,math.sin(a)*r),(math.cos(a)*(r+.24),math.sin(a)*(r+.24)),(math.cos(a+.13)*(r+.24),math.sin(a+.13)*(r+.24)),(math.cos(a+.13)*r*1.03,math.sin(a+.13)*r)],.08,mat("#f3eee2"),(0,.23,0),bevel=.012) for a in [math.pi*i/22 for i in range(22)]]
    for y in(.3,1.72):
        for i in range(13): x=-W+.2+(2*W-.4)*i/12; box((x,y,Z(x)+.3),(.15,.15,.62),st,bevel=.02); ball((x,y,Z(x)+.68),.1,st,seg=14)
        for dz in(.5,.28): tube([(x,y,z+dz) for x,z in pts[1:-1]],.05,st,res=3)
    person((-.35,1.0,2.52),.36,"#4f8fc9","#fff",arms=((-.7,1.0),(1.1,1.8))); person((.35,1.0,2.52),.35,"#ff8fa6","#fff",style="lady",female=True,arms=((-1.0,1.0),(.7,1.0))); para=__import__("nature").umbrella; para(.0,.9,4.0,.42,"#ff7f5e",(-6,0,0),14,c2="#fff3dc")
    willow(-2.75,2.6,1.75); willow(3.0,4.2,1.9,"#a3cc6c")
    with made() as b: fuse([ball((0,0,.12),(1.0,.32,.2)),ball((.9,0,.22),(.3,.12,.1)),ball((-.9,0,.22),(.3,.12,.1))],mat("#8a5a36",vary=.2),.04,4); slab([(math.cos(math.pi*i/14)*.5,math.sin(math.pi*i/14)*.42) for i in range(15)],.5,mat("#d9b06a",vary=.25,vscale=9),(0,0,.25),bevel=.02); kit.lantern((.72,0,.6),.1,"#e8281a",1)
    b.place((.75,-1.35,0),(0,0,14),.85); lm=mat("#5da66a",rough=.5); [cyl((x,y,.02),q,.03,lm,seg=24,bevel=.01) for x,y,q in((-1.9,-1.2,.35),(-1.4,-1.7,.28),(-2.3,-1.9,.3),(2.2,-2.0,.32))]; [flower((x,y,.12),.32,mat("#ff9dbb",sss=.4),mat("#ffd24a"),8,(0,0,0),40,.3,2) for x,y in((-1.65,-1.35),(2.1,-1.85))]; petals(20)
def yellowriver():
    sky([(0,"#e9dfc8"),(.5,"#eef1ee"),(1,"#9cc4ea")],"#fbf5e6",.85); day(1100); view(pitch=17,cz=2.8,height=7.2); rk=mat("#b9824a",color2="#8f5c34",vscale=1.2,rough=.9,bump=.5,bscale=6); wt=mat("#d9a24e",rough=.25,coat=.6,vary=.25,vscale=2.2); fo=mat("#fff3d9",rough=.6,sss=.4)
    def rock(x,y,z,s,k):
        o=ball((x,y,z),1,rk,seg=48); 
        for p in o.data.vertices: p.co*=1+.42*noise.noise(p.co*1.5+Vector((k*3.1,k,0)))
        o.scale=s
    for i,(x,y,z,s) in enumerate(((-3.0,1.5,2.2,(1.7,1.5,2.6)),(3.0,1.8,2.0,(1.7,1.6,2.7)),(-2.9,-1.2,.3,(1.2,1.1,1.0)),(3.0,-1.4,.2,(1.3,1.1,1.0)),(-1.0,2.7,3.0,(.55,.7,.7)),(1.1,2.6,1.7,(.5,.6,.8)),(.2,1.3,.7,(.5,.5,.45)))): rock(x,y,z,s,i)
    steps=((4.3,4.0,3.3,1.55),(3.3,2.9,2.0,1.75),(2.0,1.8,.75,2.1),(.75,.7,-.1,2.4))
    for q,(z0,y,z1,w) in enumerate(steps):
        for i in range(44): x=-w+2*w*i/43; a=.1*math.sin(i*1.9+q); tube([(x*.9,y+.8,z0+.03),(x,y+.1,z0+a*.3),(x*1.04,y-.28+a,z0-.45),(x*1.07,y-.4+a,(z0+z1)/2-.1),(x*1.1,y-.45+a,z1-.1)],[.09,.085,.08],wt if i%5 else fo,res=3)
        for _ in range(90): ball((R.uniform(-w,w)*1.12,y-.55+R.gauss(0,.18),z1+R.uniform(-.08,.22)),R.uniform(.06,.2),fo,seg=10)
    ground(wt,-.25,.22,1.1,30,y0=-7); box((0,9,3.9),(7,10,.9),wt,bevel=.1); [peak(x,y,h,w,mat(c,rough=1),x+3,1.1,.4,z=3) for x,y,h,w,c in((-5,20,5,6,"#d0a878"),(5,22,6,7,"#c69a68"),(0,34,7,11,"#dcc0a0"))]; mist(16,5.0,4,"#f0ead8",.8,60); mist(5,4.6,1.6,"#f3ead6",.75,60); mist(-.6,.5,1.8,"#fff3da",.45); [ball((R.uniform(-2.2,2.2),R.uniform(-2.4,-.8),R.uniform(.0,.12)),R.uniform(.04,.13),fo,seg=10) for _ in range(120)]
def yangtze():
    sky([(0,"#d3e6ef"),(.5,"#e9f3f4"),(1,"#92bfe6")],"#f3f9fa",.85); day(1050); view(pitch=13,cz=2.9,height=7.2); gm=mat("#8fb487",color2="#6f9a7a",vscale=.8,rough=.95,bump=.4,bscale=5)
    kit.water(color="#5fa3b8",waves=.12,z=0); 
    for i,(x,y,h,w,c) in enumerate(((-3.6,3,6.2,2.7,"#7faa7c"),(3.8,4,6.8,2.9,"#75a27c"),(-3.4,9,7.0,3.0,"#8fb595"),(3.4,11,7.8,3.2,"#88b0a0"),(-2.8,17,8.6,3.5,"#a5c5b8"),(3.6,20,9.5,4,"#a0c0c4"),(-.5,32,10,7,"#c0d6de"))): karst(x,y,h,w,mat(c,color2=c,vary=.2,vscale=1.1,rough=.95,bump=.4,bscale=4),i)
    [mist(y,1.0+y*.06,2.4+y*.1,"#eef6f6",.5,50) for y in(6,13,24)]
    for i in range(9): x=R.choice([-1,1])*R.uniform(2.0,2.8); pine(x,R.uniform(0,2),.0,R.uniform(.4,.65),n=4)
    def junk(x,y,s,r,c):
        with made() as b:
            fuse([ball((0,0,.15),(1.25,.4,.28)),ball((1.1,0,.42),(.35,.26,.2)),ball((-1.1,0,.46),(.32,.3,.24))],mat("#8a5230",vary=.2),.045,4)
            for mx,h,w in((-.35,2.5,1.15),(.65,1.9,.85)):
                tube([(mx,0,.3),(mx,0,h+.35)],.035,mat("#6b4226"),smooth=False); P=[(mx-w*.35,.55),(mx+w*.65,.7)]; 
                slab([(mx-w*.35,.5),(mx+w*.68,.62),(mx+w*.72,h*.62),(mx+w*.4,h+.1),(mx-w*.22,h*.95)],.03,mat(c,rough=.7,sss=.2),(0,-.05,0),bevel=.008); [tube([(mx-w*.36+.03*i,-.09,.55+i*(h-.6)/5.2),(mx+w*(.7-.04*i),-.09,.72+i*(h-.6)/5.2)],.018,mat("#f3dcae"),smooth=False,res=1) for i in range(6)]
            box((-.75,0,.55),(.5,.4,.35),mat("#c99a5e"),bevel=.03)
        b.place((x,y,0),(0,0,r),s)
    junk(-.35,.1,1.1,-22,"#e2543a"); junk(.9,4.5,.75,14,"#f0a04a"); junk(-.6,10,.7,-10,"#e2543a"); w=mat("#fff",rough=.4); [torus((-.35,.0,.01),r,.014,w).__setattr__("scale",(1,.5,1)) for r in(1.6,2.0)]
    [ (tube([(x-.22*s,0,z+.1*s),(x-.08*s,0,z+.13*s),(x,0,z),(x+.08*s,0,z+.13*s),(x+.22*s,0,z+.1*s)],[.004,.02*s,.02*s,.004],mat("#4a5a66"),res=2)) for x,z,s in((-.6,5.3,1),(.1,5.6,1.1),(.7,5.2,.9),(-.1,5.0,.7))]
def pavilion(loc,s,rf="#4f7fae",red="#c8402c",tiers=1):
    with made() as g:
        r=mat(red,rough=.4,coat=.3); cyl((0,0,.12),1.3,.24,mat("#e6e0d2"),seg=6); z=.24
        for t in range(tiers):
            k=1-.22*t; [cyl((math.cos(i*1.0472)*k,math.sin(i*1.0472)*k,z+.55),.055,1.1,r,seg=14,bevel=0) for i in range(6)]; torus((0,0,z+1.05),k,.05,r,seg=6); v=[];f=[]; N=48;K=8; rm=mat(rf,rough=.4,coat=.3)
            for i in range(K+1):
                u=i/K
                for j in range(N): a=6.2832*j/N; e=abs(((j%8)/8)-.0); c=min(e,1-e)*2; rr=(1.45*k*(1-u)**1.0+.04)*(1.05-.12*(1-abs(1-c*1))*1) ; q=(1-c)**3*(1-u)**2; v.append((math.cos(a)*(rr+q*.18),math.sin(a)*(rr+q*.18),z+1.1+.85*k*u**1.4+q*.25))
            for i in range(K):
                for j in range(N): f.append((i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j))
            me=bpy.data.meshes.new("r"); me.from_pydata(v,[],f); me.update(); o=_obj(me,rm); a=o.modifiers.new("s","SOLIDIFY"); a.thickness=.05
            [tube([(v[i*N+j][0],v[i*N+j][1],v[i*N+j][2]+.03) for i in range(K+1)],.035 if j%8==0 else .016,rm,res=2) for j in range(0,N,2)]; z+=1.1+.5*k
        lathe([(.1,0),(.14,.1),(.06,.22),(.1,.32),(.01,.55)],gold(),(0,0,z+.3))
    g.place(loc,(0,0,0),s)
def westlake():
    sky([(0,"#cfe4ee"),(.5,"#eaf3f7"),(1,"#9fc6ea")],"#f5fafc",.85); day(1000); view(dof=.45,pitch=11,cz=2.6); kit.water(color="#78b2cc",waves=.07,z=0); [peak(x,y,h,w,mat(c,rough=1),x+4,1.05,.22) for x,y,h,w,c in((-4.5,18,3.6,7,"#a3c6cf"),(4.5,20,4.6,8,"#94bacb"),(0,30,5.6,11,"#b9d2e0"))]; mist(13,1.0,2.8,"#f0f7fa",.8,50)
    with made() as g: 
        z=0
        for i in range(6): k=1-.12*i; cyl((0,0,z+.22),.42*k,.44,mat("#e8d2ac"),seg=8,bevel=.01); lathe([(.72*k,0),(.5*k,.1),(.4*k,.22)],mat("#8a6a4a"),(0,0,z+.42),smooth=False,seg=8); z+=.6
        lathe([(.12,0),(.02,.6)],gold(),(0,0,z))
    g.place((2.0,15,2.4),scale=1.0)
    pavilion((-.35,1.4,.15),1.28,tiers=2); box((-.35,1.4,.08),(3.6,3.2,.2),mat("#cfd6d2",bump=.3),bevel=.05); [box((1.6+.62*i,1.2+.0*i,.2),(.6,.55,.08),mat("#e6e0d2"),bevel=.02) for i in range(4)]
    willow(-2.65,.8,1.8); willow(2.75,2.8,1.7,"#a3cc6c")
    with made() as b: fuse([ball((0,0,.12),(1.0,.3,.2)),ball((.92,0,.24),(.3,.1,.1)),ball((-.92,0,.24),(.3,.1,.1))],mat("#7a5236",vary=.2),.04,4); person((-.55,0,.15),.24,"#4f7fc9","#fff"); slab([(math.cos(math.pi*i/14)*.42,math.sin(math.pi*i/14)*.4) for i in range(15)],.45,mat("#cfe0f0"),(.2,0,.25),bevel=.02); tube([(-.8,0,.9),(-1.2,-.1,-.1)],.018,mat("#a8693a"),smooth=False)
    b.place((1.15,-1.2,0),(0,0,-12),.95); lm=mat("#5da68a",rough=.5); [cyl((x,y,.02),q,.03,lm,seg=24,bevel=.01) for x,y,q in((-2.0,-1.0,.4),(-1.4,-1.5,.32),(-2.3,-1.8,.35),(-.7,-2.0,.3),(2.4,-2.2,.35),(-1.0,-1.0,.25))]; [flower((x,y,.15),s,mat("#ff9dc0",sss=.4),mat("#ffd24a"),9,(8,0,0),38,.28,3) for x,y,s in((-1.75,-1.3,.48),(-.85,-1.65,.4),(-2.35,-1.2,.35),(2.2,-2.0,.36))]; petals(24,"#ffb7d0")
def bund():
    sky([(0,"#f9d9e2"),(.45,"#f3e0ef"),(1,"#8fb2ec")],"#f6ecf8",.8); lamp((-7,-7,9),1000,"#ffe8dc",4); lamp((7,8,6),700,"#ffd0dc",4); view(pitch=7,cz=2.85,height=7.0); kit.water(color="#8fa6d8",waves=.1,z=0); gl=lambda c:mat(c,rough=.12,metal=.35,coat=.8); W=mat("#fff2c9",emit=1.2)
    Y=6
    r=glaze("#e65a86",metal=.2); s=mat("#e8e6ee",rough=.35,metal=.3) # pearl tower
    for a in(.5,2.6,4.7): tube([(-.55+math.cos(a)*.62,Y+math.sin(a)*.62,0),(-.55+math.cos(a)*.2,Y+math.sin(a)*.2,2.0)],.09,s,smooth=False)
    for dx,dy in((-.14,-.08),(.14,-.08),(0,.15)): tube([(-.55+dx,Y+dy,.0),(-.55+dx,Y+dy,5.1)],.085,s,smooth=False)
    ball((-.55,Y,1.75),.72,r); ball((-.55,Y,4.25),.5,r); ball((-.55,Y,5.35),.2,r); [ball((-.55,Y-.1,2.7+.32*i),.17,r,seg=16) for i in range(4)]; lathe([(.09,0),(.05,.6),(.01,1.35)],s,(-.55,Y,5.4)); [torus((-.55,Y,z),q,.02,W) for z,q in((1.75,.73),(1.55,.71),(1.95,.71),(4.25,.51))]
    # tower that twists, tower with an opening, stepped tower
    v=[];f=[]; N=40;K=40
    for i in range(K+1):
        t=i/K; sc=.56*(1-.45*t); 
        for j in range(N): a=6.283*j/N; rr=sc*(1+.13*math.cos(3*a)); b=a+t*2.1; v.append((1.45+math.cos(b)*rr,Y+1.5+math.sin(b)*rr,6.6*t))
    for i in range(K):
        for j in range(N): f.append((i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j))
    me=bpy.data.meshes.new("t"); me.from_pydata(v,[],f); me.update(); _obj(me,gl("#a9c3ee")); [torus((1.45,Y+1.5,6.6*t),.56*(1-.45*t)*1.02,.012,mat("#eef4ff"),seg=40) for t in [i/16 for i in range(1,16)]]
    slab([(-.45,0),(.45,0),(.36,4.6),(.22,5.35),(-.22,5.35),(-.36,4.6)],.5,gl("#7f9fe0"),(2.45,Y+2,0),bevel=.03,holes=[[(-.2,4.55),(.2,4.55),(.14,5.05),(-.14,5.05)]]); [box((.65,Y+2.2,.45+.75*i),(.75-.09*i,.6-.06*i,.75),gl("#c9b6e6"),bevel=.03) for i in range(6)]; lathe([(.1,0),(.01,.8)],s,(.65,Y+2.2,4.5))
    for i in range(26): x=-3.8+7.6*i/25; h=R.uniform(.8,2.3)*(1 if abs(x+.55)>.8 else .6); y=Y+R.uniform(1,3.5); w=R.uniform(.28,.5); box((x,y,h/2),(w,.5,h),gl(R.choice(["#b9c9f0","#d6c3e8","#f0c6d6","#a5bce8"])),bevel=.015); [box((x-w*.3+w*.6*q/2,y-.26,.25+k*.3),(.05,.01,.09),W,bevel=0) for k in range(int(h/.3)) for q in range(3) if R.random()<.5]
    st=mat("#e6dccb",rough=.75,vary=.05); box((0,-1.6,-.2),(9,2.2,.7),st,bevel=.03); [box((-2.8+.7*i,-.75,.45),(.12,.12,.65),st,bevel=.02) for i in range(9)]; [box((0,-.75,z),(8,.1,.07),st,bevel=.01) for z in(.75,.42)]; 
    for x in(-1.95,2.0): lathe([(.14,0),(.07,.15),(.05,1.9)],mat("#3f4660",rough=.4),(x,-1.0,.15)); ball((x,-1.0,2.25),.2,mat("#fff0c4",emit=1.6)); [ball((x+d*.3,-1.0,2.0),.14,mat("#fff0c4",emit=1.6)) for d in(-1,1)]; tube([(x-.3,-1,1.95),(x,-1,1.75),(x+.3,-1,1.95)],.03,mat("#3f4660"))
    person((-.45,-1.5,.15),.4,"#4f7fc9","#fff",style="bun",arms=((-.7,1),(1.0,1.2)),rot=(0,0,20)); person((.45,-1.5,.15),.38,"#ff8fa6","#fff",style="lady",female=True,arms=((-1.0,1.2),(.7,1)),rot=(0,0,-20)); [cloud(x,16,z,q,mat("#fff4f8",rough=1,sss=.5),i) for i,(x,z,q) in enumerate(((-3.2,6.6,1.6),(3.6,7.4,1.5),(-.3,8.4,1.2)))]
    with made() as b: fuse([ball((0,0,.12),(1.1,.32,.22))],mat("#fff"),.04,4); box((0,0,.45),(1.1,.42,.3),mat("#fff7ea"),bevel=.05); box((-.1,0,.72),(.6,.36,.22),mat("#e65a86"),bevel=.04)
    b.place((-1.9,3.2,0),(0,0,8),.8)
def soldier(loc,s=1,rot=0,full=True):
    c=mat("#c98a5c",rough=.8,vary=.22,vscale=3,bump=.2,bscale=18); d=mat("#a86c44",rough=.8,vary=.2,vscale=4)
    with made() as g:
        lathe([(.01,0),(.62,0),(.66,.1),(.6,.5),(.52,1.2),(.6,1.75),(.42,2.15),(.2,2.25)],c,flutes=8,fdepth=.02); [ball((k*.26,-.32,.02),(.2,.36,.14),d) for k in(-1,1)]
        for r in range(7):
            for i in range(7): x=(i-3)*.155; y=-math.sqrt(max(.02,.36-x*x))*(.98 if r<4 else .93); box((x,y-.01,1.02+r*.155),(.145,.05,.145),d if (r+i)%2 else c,(0,0,math.degrees(x*1.6)),bevel=.012); ball((x,y-.05,1.02+r*.155+.03),.018,c,seg=8)
        for k in(-1,1): tube([(k*.45,0,2.0),(k*.72,-.1,1.5),(k*.52,-.55,1.15)],[.22,.2,.15],c); ball((k*.5,-.62,1.12),.13,c); [box((k*(.5+.06*q),-.02,2.05-.13*q),(.3,.42,.1),d,(0,k*(20+12*q),0),bevel=.02) for q in range(3)]
        torus((0,0,2.18),.24,.09,c); ball((0,-.02,2.72),(.45,.42,.5),c); ball((0,-.02,2.72),(.46,.43,.51),c); [ball((k*.45,.02,2.68),(.06,.08,.13),c) for k in(-1,1)]; lathe([(.5,0),(.48,.2),(.3,.42),(.01,.5)],d,(0,.03,2.88)); ball((.12,.06,3.42),(.17,.17,.2),d); tube([(-.4,-.12,2.93),(0,-.4,2.97),(.4,-.12,2.93)],.035,d)
        for k in(-1,1): tube([(k*.1,-.43,2.84),(k*.22,-.42,2.87),(k*.32,-.35,2.82)],.025,d); ball((k*.18,-.41,2.75),(.08,.04,.035),d); tube([(k*.02,-.45,2.52),(k*.13,-.45,2.5),(k*.22,-.4,2.55)],[.03,.03,.006],d)
        fuse([ball((0,-.44,2.68),(.06,.07,.12)),ball((0,-.46,2.6),(.08,.06,.05))],c,.02,3); tube([(-.08,-.43,2.42),(.08,-.43,2.42)],.02,d,smooth=False)
    return g.place(loc,(0,0,rot),s),g
def terracotta():
    sky([(0,"#2a160e"),(.5,"#4a2a1a"),(1,"#160c0a")],"#a87a58",.3); night(1300,"#ffd6a8",1100,"#ff9a4a"); view(dof=.35,pitch=13,cz=2.65); ground(mat("#6b4228",rough=.95,vary=.2,bump=.4,bscale=8),0,.04)
    e,g=soldier((0,-.55,0),1.42); 
    for y in range(5):
        for x in range(-3,4):
            if y==0 and abs(x)<1: continue
            px=x*1.55+(0 if y%2==0 else .0); py=.9+y*2.0
            clone(g,(px if y else x*1.75,py-.0,0),(0,0,R.uniform(-5,5)),1.12+R.uniform(-.03,.05))
    for x in(-3.0,3.0): pass
    [box((x,6,.55),(.35,16,1.1),mat("#5b3822",rough=.95,bump=.4,bscale=5),bevel=.05) for x in(-6,6)]; mist(3.2,1.2,3,"#c98a54",.12); mist(8,1.8,5,"#d89a5c",.3); L=bpy.data.lights.new("s","SPOT"); L.energy=2600; L.color=(1,.8,.55); L.spot_size=.7; L.spot_blend=.8; o=link(bpy.data.objects.new("s",L)); o.location=(-2.5,-3,9); o.rotation_euler=(Vector((0,-.5,2))-Vector((-2.5,-3,9))).to_track_quat("-Z","Y").to_euler(); motes(46,"#ffc98a",5,(.01,.025))
def forbiddencity():
    sky([(0,"#e0703a"),(.4,"#8a2f5a"),(1,"#14143f")],"#d08a90",.4); night(1000,"#ffd9b8",1400,"#ff9a5a"); view(dof=.5,pitch=9,cz=2.85); stars(60,s=(.015,.04)); ball((1.55,26,8.6),1.0,mat("#fff1c9",emit=1.8))
    st=mat("#f0e6da",rough=.6); gr=mat("#8a7f86",rough=.6,vary=.12); ground(gr,0); [box((0,-3+y*.8,.004),(3.2,.02,.01),mat("#6b6068"),bevel=0) for y in range(9)]
    red=mat("#b5281e",rough=.4,coat=.3); yl=mat("#f2b02c",rough=.28,metal=.25,coat=.5); yd=mat("#cf8a16",rough=.3,metal=.3)
    for i in range(3): box((0,5.0,.2+.4*i),(7.2-.6*i,4.4-.4*i,.4),st,bevel=.03); [box((-3.4+.3*i+(6.8-.6*i)*q/18,5.0-2.2+.2*i,.52+.4*i),(.07,.07,.26),st,bevel=.01) for q in range(19)]; box((0,5.0-2.2+.2*i,.6+.4*i),(6.9-.6*i,.05,.05),st,bevel=.01)
    [box((0,1.6+.17*i,.05+.1*i),(1.7,.22,.11),st,bevel=.008) for i in range(12)]; slab([(-.32,0),(.32,0),(.32,2.2),(-.32,2.2)],.04,mat("#d9cbb8",bump=1,bscale=5),(0,1.5,.12),(-60,0,0),bevel=.01)
    with made() as g: hall(5.0,2.6,1.35,mat("#d8502e",emit=.12),yl,yd,red,door=mat("#ffa53a",emit=.55),rh=.55,over=.5,lift=.32,cols=8)
    g.place((0,5.0,1.2))
    with made() as g: hall(3.8,1.9,.55,mat("#2f6f8a",emit=.1),yl,yd,red,rh=1.05,over=.5,lift=.36,cols=8)
    g.place((0,5.0,2.95)); glow((0,2.4,2.0),35,"#ffb35a",.4)
    for d in(-1,1):
        with made() as g: # guardian lion
            m=gold("#e0a23a",rough=.35); fuse([ball((0,.2,.9),(.45,.5,.6)),ball((0,-.05,1.55),(.5,.45,.48)),ball((0,-.4,1.42),(.28,.2,.2)),tube([(-.25,-.2,1.0),(-.28,-.45,.3)],.17),tube([(.25,-.2,1.0),(.28,-.45,.3)],.17),ball((0,.35,.35),(.55,.55,.32))],m,.04,5); [ball((math.cos(a)*.48,.12,1.6+math.sin(a)*.45),.15,m,seg=12) for a in [i*.55 for i in range(-1,8)]]; [ball((k*.17,-.46,1.62),.055,mat("#1a0f0a")) for k in(-1,1)]; box((0,0,-.0),(1.2,1.4,.5),st,bevel=.04); ball((.3,-.55,.4),.17,m)
        g.place((d*1.85,-.3,.25),(0,0,-d*12),1.05)
        kit.lantern((d*1.7,3.0,2.45),.24,"#ff4a26",4)
    motes(36,"#ffc86a",9); confet=None
def guilin():
    sky([(0,"#f0a46a"),(.4,"#a85a86"),(1,"#1b2358")],"#b58ab0",.4); night(1700,"#ffd9c0",1500,"#ffa060"); view(pitch=10,cz=2.8,height=7.1); ball((-.7,60,10.5),3.0,mat("#ffe2b0",emit=1.7)); kit.water(color="#5a4f8a",waves=.05,z=0)
    for i,(x,y,h,w,c) in enumerate(((-2.9,5,5.6,1.35,"#3f5f6a"),(-1.3,8,4.3,1.1,"#4c6b7a"),(2.9,6,6.3,1.4,"#3c5c6c"),(1.5,9.5,5.0,1.15,"#536f86"),(3.9,11,5.6,1.4,"#5f7892"),(-3.9,11,7.2,1.6,"#5d7390"),(-.2,15,6.0,1.4,"#6f7fa5"),(-2.4,20,8.2,1.9,"#8086b0"),(2.4,22,9.0,2.1,"#7d86b4"),(.3,30,8.5,2.2,"#9a92bc"),(5,28,9,2.4,"#9a92bc"),(-5.5,28,9,2.4,"#9a92bc"))): karst(x,y,h,w,mat(c,rough=.95,vary=.3,vscale=1.5,bump=.5,bscale=5),i)
    [mist(y,.8+y*.05,2.2+y*.1,"#e8a898",.42,60) for y in(7,12.5,18,25)]
    rm=mat("#a8793f",vary=.25)
    with made() as b:
        [tube([(-1.5+.0*i,-.36+.12*i,.12+.0),(-.6,-.36+.12*i,.06),(.7,-.36+.12*i,.06),(1.55,-.36+.12*i,.3)],.062,rm) for i in range(7)]; [box((x,0,.14),(.07,.85,.05),mat("#7a5228"),bevel=.01) for x in(-.9,0,.8)]
        def hat(): lathe([(1.02,0),(.55,.28),(.02,.66)],mat("#d9b56a",vary=.2,vscale=9),(0,.02,3.05),smooth=False)
        person((-.15,0,.1),.5,"#2f5f8a","#cfd8e0",style="none",arms=((-1.0,1.0),(1.1,2.0)),extra=hat,belt="#cfd8e0",emit=.05); tube([(.42,-.2,2.35),(.3,-.35,-.2)],.025,mat("#c99a4a"),smooth=False); lx=mat("#ffc04a",emit=6); ball((1.35,0,.95),.13,lx); tube([(1.35,0,.3),(1.4,0,1.25),(1.35,0,1.12)],.018,mat("#5b3a1c"))
        for x,r in((-.95,20),(.7,-30)): bk=mat("#17151f",rough=.4); fuse([ball((x,0,.45),(.2,.14,.24)),tube([(x,0,.6),(x+.05,-.02,.85),(x+.02,-.05,1.0)],[.09,.06,.07])],bk,.025,3); lathe([(.035,0),(.005,.18)],mat("#f2a53d"),(x+.05,-.08,1.02),(80,0,r))
    b.place((.1,-.6,0),(0,0,-14),1.12); glow((1.55,-1.2,1.2),45,"#ffb04a",.1); birds=mat("#1a1838"); [tube([(x-.22*s,2,z+.1*s),(x-.08*s,2,z+.13*s),(x,2,z),(x+.08*s,2,z+.13*s),(x+.22*s,2,z+.1*s)],[.004,.02*s,.02*s,.004],birds,res=2) for x,z,s in((.6,5.2,1),(1.1,5.5,1.1),(1.5,5.1,.8))]; motes(26,"#ffd9a0",8)
def greatwall(): import pilot; pilot.wall()
