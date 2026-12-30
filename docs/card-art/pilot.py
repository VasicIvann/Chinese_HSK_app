from kit import *
def snow():
    sky([(0,"#e8f1fa"),(.45,"#cfe1f3"),(1,"#8fb4dc")],"#cfe0f5",.8); lamp((-6,-8,10),1100,"#fff0df",3); lamp((6,8,7),500,"#bcd6ff",4); view(dof=.35)
    sn=mat("#fbfdff",rough=.6,sss=.5,bump=.15,bscale=30); ground(sn,0,.25,.5,fn=lambda x,y:.02*y+ .25*math.sin(x*.7+y*.3))
    tr=mat("#4d7f74",vary=.3)
    for x,y,s in((-1.75,1.5,1.25),(1.9,2.6,1.4),(-.7,6,1.3),(.9,8,1.5),(2.9,7,1.6),(-3,6,1.7)):
        cyl((x,y,.3*s),.12*s,.6*s,mat("#6b4a38"))
        for k in range(4):
            r=(1-.2*k)*s*.95; z=(.75+k*.68)*s; lathe([(.02,.95*s),(r*.45,.42*s),(r,0),(r*.8,.03)],tr,(x,y,z),flutes=9,fdepth=.06); lathe([(.015,1.0*s),(r*.42,.5*s),(r*.86,.17*s),(r*.93,.1*s),(r*.7,.06*s)],sn,(x,y,z),flutes=9,fdepth=.1)
    with made() as g:
        im=mat("#ffffff",rough=.12,emit=.35,coat=1)
        for i in range(6):
            a=math.radians(60*i); d=Vector((math.cos(a),0,math.sin(a))); tube([(0,0,0),tuple(d)],.05,im,smooth=False,res=2)
            for t,l in((.4,.3),(.65,.24),(.85,.14)):
                for s in(-1,1): b=a+s*math.pi/3; p=d*t; tube([tuple(p),(p.x+math.cos(b)*l,0,p.z+math.sin(b)*l)],.038,im,smooth=False,res=2)
    g.place((0,30,0),scale=.01)
    for x,y,z,s,r in((-1.6,-2,4.9,.62,10),(1.55,-2.5,5.3,.42,35),(1.75,-3,2.9,.5,5),(-1.9,-4,2.2,.36,20),(.2,-1,5.75,.34,50)): clone(g,(x,y,z),(12,r,20),s)
    f=ball((0,0,0),1,sn,seg=10); sprinkle(f,220,(-4,4),(-5,9),(0,8),(.02,.06))
def tiger():
    sky([(0,"#f7e6c8"),(.5,"#f3d9a8"),(1,"#bcd6e6")],"#fbeedc",.8); day(); view(dof=.5)
    ground(mat("#a9c46a",vary=.3,vscale=1.2),0,.1); grass(260,(-3,3),(-1.5,5),0,(.25,.7)); bamboo(-2.2,2.5,7,.15,.03,seed=1); bamboo(2.4,3,7,.16,-.04,seed=2); bamboo(1.8,5,7,.13,.02,seed=5); bamboo(-1.5,5.5,7,.13,-.02,seed=8)
    o="#f0932b"
    body=fuse([ball((0,.8,1.35),(1.15,1.0,1.35)),ball((0,.3,1.9),(.95,.8,.9)),ball((-.95,.1,.55),(.5,.75,.55)),ball((.95,.1,.55),(.5,.75,.55)),tube([(-.55,-.35,1.7),(-.55,-.5,.9),(-.55,-.6,.2)],.32),tube([(.55,-.35,1.7),(.55,-.5,.9),(.55,-.6,.2)],.32)],None); fur(body,o,.10,5000,12)
    head=fuse([ball((0,-.1,3.35),(1.35,1.05,1.15)),ball((-.95,.1,4.3),(.38,.2,.38)),ball((.95,.1,4.3),(.38,.2,.38)),ball((-.55,-.6,2.95),(.6,.5,.45)),ball((.55,-.6,2.95),(.6,.5,.45))],None); fur(head,o,.10,6000,12)
    wh=[ball((-.36,-1.0,2.95),(.44,.32,.34)),ball((.36,-1.0,2.95),(.44,.32,.34)),ball((0,-.95,2.65),(.35,.3,.25))]; w=fuse(wh,None); fur(w,"#fff6e8",.07,2500,12)
    for s in(-1,1): b=ball((s*.52,-.93,3.85),(.26,.16,.14)); fur(b,"#fff6e8",.06,700,12); b=ball((s*.95,-.1,4.27),(.2,.1,.22)); fur(b,"#fbd7c0",.05,500,10)
    b=ball((0,-.35,1.6),(.6,.5,.85)); fur(b,"#fff6e8",.09,2500,12)
    eyes(.52,-1.12,3.5,.17); ball((0,-1.33,3.17),(.17,.1,.12),glaze("#d8655a")); k=clay("#2a1712")
    st=mat("#2a1712",rough=.8)
    def stripe(p,r): t=tube(p,r,None,res=3); fur(t,"#2a1712",.06,900,12)
    for s in(-1,1):
        for z,l in((3.6,.5),(3.2,.55),(2.85,.42)): stripe([(s*1.42,-.2,z),(s*(1.36-l*.4),-.68,z-.03),(s*(1.25-l*.9),-.95,z)],[.02,.09,.02])
        for z in(2.1,1.6): stripe([(s*1.15,.3,z),(s*1.0,-.35,z-.05),(s*.75,-.55,z)],[.02,.09,.02])
        for z in(1.1,.7): stripe([(s*.9,-.5,z),(s*.6,-.92,z-.02),(s*.35,-.85,z)],[.02,.07,.02])
    for z,l in((4.42,.34),(4.17,.28),(3.95,.2)): stripe([(-l,-.75-(4.42-z)*.6,z+.02),(0,-.83-(4.42-z)*.65,z-.02),(l,-.75-(4.42-z)*.6,z+.02)],[.03,.07,.03])
    stripe([(0,-.7,4.5),(0,-.95,4.1),(0,-1.05,3.8)],[.03,.06,.02])
    t=fuse([tube([(.9,1.2,.5),(1.9,1.2,.8),(2.05,1,1.9),(1.7,.9,2.6)],[.24,.2])],None); fur(t,o,.1,2000,12)
def dumplings():
    sky([(0,"#d7e6f6"),(.5,"#e9f1fa"),(1,"#c3d8f0")],"#eef4fb",.9); day(1000); view(dof=.5,pitch=34,cz=1.1,height=6.6)
    ground(mat("#e4edf7",rough=.8,vary=.06,bump=.2,bscale=60),0)
    bw=mat("#d9a860",vary=.25,vscale=6,rough=.55); D=2.15
    torus((0,1.1,.32),D,.2,bw); torus((0,1.1,.62),D+.02,.1,mat("#b98545")); lathe([(D,0),(D+.08,.35),(D,.7)],bw,(0,1.1,.02))
    for i in range(13): x=-D+2*D*(i+.5)/13; box((x,1.1,.28),(.22,2*math.sqrt(max(.01,D*D-x*x)),.06),mat("#e6c07e",vary=.2),bevel=.02)
    dm=mat("#fffaf0",rough=.35,sss=.6,coat=.35)
    def dump(loc,r,s):
        with made() as g:
            b=fuse([ball((0,0,.32),(.72,.42,.36)),ball((-.55,.02,.22),(.28,.28,.2)),ball((.55,.02,.22),(.28,.28,.2)),ball((0,-.1,.2),(.75,.4,.2))],dm,.035,6)
            v=[(-.86+1.72*i/40,.05+.05*math.sin(i*1.9),.38+.42*(1-(i/20-1)**2)**.8+.035*math.sin(i*1.9)) for i in range(41)]; tube(v,[.05,.075,.075,.05],dm,res=4)
            for i in range(9): x=-.6+1.2*i/8; tube([(x,-.02,.45+.36*(1-(x/.85)**2)),(x*.97,-.2,.5+.16*(1-(x/.85)**2)),(x*.93,-.36,.36)],[.045,.045,.01],dm,res=3)
        g.place(loc,(0,0,r),s)
    for i,(x,y,r) in enumerate(((-1.05,.15,12),(.55,-.15,-14),(-.55,1.15,-8),(1.15,.95,20),(-1.3,2.1,24),(.35,2.15,-4),(1.35,2.05,-30))): dump((x,y,.3),r,.88)
    lathe([(.3,0),(.34,.05),(.55,.3),(.62,.42),(.57,.42),(.5,.28),(.28,.12),(.01,.1)],glaze("#f7fbff"),(1.75,-1.35,0)); cyl((1.75,-1.35,.3),.5,.02,glaze("#4a1d12",rough=.05),bevel=0); torus((1.75,-1.35,.42),.6,.025,glaze("#2f63bd"))
    for y in(-1.75,-1.45): tube([(-2.6,y-.3,.1),(1,y+.05,.14)],[.05,.035],glaze("#2b4d94"),smooth=False)
    mist(-1,3.4,2.2,"#ffffff",.3)
def panda():
    sky([(0,"#10261d"),(.5,"#173a35"),(1,"#0c1a33")],"#3b5f6b",.35); night(500,"#bcd0ff",1100,"#ffc27a"); view(dof=.45)
    ground(mat("#24492f",vary=.4),0,.1); grass(240,(-3,3),(-1.5,4),0,(.2,.6),mat("#4c8a48",sss=.2))
    for i,(x,y,r) in enumerate(((-2.1,2.2,.16),(2.2,2.4,.17),(-1.4,4.5,.14),(1.3,5,.14),(2.9,4.5,.15),(-2.9,4.2,.14))): bamboo(x,y,7.5,r,R.uniform(-.03,.03),glaze("#5f9a45",vary=.3),10,i,mat("#4f9447",sss=.2))
    W="#fbf6ec"; K="#15100f"
    b=fuse([ball((0,.5,1.35),(1.35,1.1,1.4)),ball((0,.2,2.0),(1.05,.85,.9))],None); fur(b,W,.13,6000,14)
    b=fuse([tube([(-1.05,.1,2.35),(-1.35,-.5,1.75),(-.75,-1.05,1.75)],[.42,.36]),tube([(1.05,.1,2.35),(1.4,-.5,1.8),(.9,-1.05,2.05)],[.42,.36]),ball((0,.45,2.45),(1.15,.75,.34))],None); fur(b,K,.12,5000,12)
    for s in(-1,1):
        b=fuse([tube([(s*.8,.2,.6),(s*1.1,-.7,.5),(s*1.25,-1.15,.62)],[.5,.42]),ball((s*1.27,-1.2,.7),(.42,.28,.46))],None); fur(b,K,.11,3500,12); ball((s*1.27,-1.52,.62),(.2,.05,.17),clay("#5a4440"))
        b=ball((s*1.0,.1,4.55),(.42,.28,.42)); fur(b,K,.1,1800,12)
    h=fuse([ball((0,-.1,3.6),(1.45,1.1,1.2)),ball((-.7,-.4,3.2),(.7,.7,.6)),ball((.7,-.4,3.2),(.7,.7,.6)),ball((0,-1.0,3.2),(.5,.4,.36))],None); fur(h,W,.12,8000,14)
    for s in(-1,1): b=ball((s*.6,-1.06,3.62),(.32,.15,.4),rot=(0,s*28,0)); fur(b,K,.06,1500,12)
    eyes(.55,-1.27,3.66,.13); ball((0,-1.46,3.32),(.19,.12,.13),glaze(K)); 
    tube([(-1.5,-1.2,1.5),(0,-1.4,1.9),(1.7,-1.35,2.4)],.1,glaze("#8fc458",vary=.2)); 
    lf=petal(1,.12,mat("#7cc04e",sss=.3),-.15,.55)
    for a,x in((40,1.6),(-10,1.75),(80,1.5),(-50,1.6)): copy(lf,(x,-1.35,2.4),(-20,0,a-90),.85)
    lf.hide_render=True; f=ball((0,0,0),1,mat("#ffd98a",emit=14),seg=8); sprinkle(f,26,(-2.6,2.6),(-2.5,3),(.3,6),(.02,.045))
def phoenix():
    sky([(0,"#fff0c2"),(.5,"#ffdf95"),(1,"#f2b45a")],"#ffeccb",.9); lamp((-6,-8,10),1100,"#fff2d8",3); lamp((6,8,8),900,"#ffd9a0",4); view(dof=.6)
    g=gold("#ffc44d",rough=.3); red=mat("#e2431e",rough=.3,metal=.35,coat=.5,vary=.25); or_=mat("#ff9326",rough=.3,metal=.4,coat=.5)
    b=fuse([ball((0,0,3.0),(.5,.55,.8),rot=(0,20,0)),tube([(-.1,0,3.5),(-.35,-.1,4.2),(-.15,-.2,4.75),(.15,-.3,4.95)],[.36,.2]),ball((.15,-.3,5.0),(.27,.25,.26)),ball((.25,.1,2.35),(.35,.35,.5))],red,.04,8)
    ball((.14,-.3,5),(.27,.27,.27),red); lathe([(.09,0),(.06,.2),(.005,.42)],g,(.36,-.35,4.98),(0,105,0)); eyes(0,0,0,.001); ball((.27,-.54,5.05),.05,glaze(EYE)); ball((.28,-.58,5.07),.015,mat("#fff",emit=3))
    for a,l in((0,.7),(18,.62),(-18,.6),(36,.45)): t=tube([(.05,-.25,5.2),(-.05-.2*math.sin(math.radians(a)),-.2,5.2+l*.6),(-.25-math.sin(math.radians(a))*l,-.2,5.2+l*.9)],[.03,.02],g,res=2); ball((-.25-math.sin(math.radians(a))*l,-.22,5.2+l*.9),.07,or_,seg=12)
    fe=lambda l,w,m,c=.15: petal(l,w,m,c,.5)
    pr=[fe(1,.13,red),fe(1,.12,or_),fe(1,.12,g)]
    for s in(-1,1): # wings
        for row,(L,n,m,y) in enumerate(((2.35,11,0,.35),(1.7,10,1,.2),(1.05,9,2,.05))):
            for i in range(n):
                t=i/(n-1); a=math.radians(68-105*t) ; root=(s*(.35+.55*t*0+ .75*(1-t)*.6),y-.05*i*.1,3.35+.45*(1-t)); l=L*(1-.35*t)
                o=copy(pr[m],root,None,(l*1.05,l,l)); d=Vector((s*math.cos(a),.05,math.sin(a))); o.rotation_mode="QUATERNION"; o.rotation_quaternion=d.to_track_quat("Y","Z")
    for k in range(7): # tail
        x=(k-3)*.42; pts=[(.25,.15,2.2),(.3+x*.5,.25,1.4),(.1+x*1.1,.1,.5),(-.1+x*1.75,-.2,-.25+abs(x)*.25)]; tube(pts,[.05,.03],g,res=2); sp=spline(pts,8)
        for i in range(6,len(sp)-1):
            for s in(-1,1): o=copy(pr[k%2],sp[i],None,.42*(.6+.5*i/len(sp))); d=(Vector(sp[i+1])-Vector(sp[i])).normalized()+Vector((s*.75,-.1,.1)); o.rotation_mode="QUATERNION"; o.rotation_quaternion=d.to_track_quat("Y","Z")
        e=sp[-1]; ball((e[0],e[1]-.05,e[2]),(.24,.06,.3),g); ball((e[0],e[1]-.12,e[2]),(.15,.05,.19),mat("#1f8f8a",metal=.5,rough=.25,coat=1)); ball((e[0],e[1]-.17,e[2]),(.07,.04,.09),mat("#7a1210",coat=1,rough=.2))
    for p in pr: p.hide_render=True
    cm=mat("#fff6e2",rough=.9,sss=.4)
    for i,(x,y,z,s) in enumerate(((-1.9,2,5.9,.7),(2.0,3,1.6,.8),(-2.2,3,1.2,.8),(1.9,3,5.8,.55))): cloud(x,y,z,s,cm,i)
def wall():
    sky([(0,"#fff1c9"),(.55,"#ffe2a0"),(1,"#f0b256")],"#ffe9c4",.8); lamp((-9,2,7),2600,"#ffd9a0",2,(0,8,2)); lamp((6,-9,9),500,"#fff2dd",5); view(pitch=16,cz=2.9,height=7.4)
    gm=mat("#b5a04c",color2="#7f8a3d",vscale=1.6,rough=.9,bump=.6,bscale=9)
    st=mat("#e0c08a",vary=.22,vscale=5,rough=.85,bump=.3,bscale=20)
    path=[(-3.4,-1.5),(-1.2,.2),(1.1,1.6),(1.7,3.4),(.2,5.2),(-1.6,7.2),(-1.2,9.8),(1.0,12),(2.6,15),(1.2,19)]; hs=[.3,.75,1.15,1.9,2.3,2.15,3.0,3.9,4.2,5.2]
    sp=spline([(a,b,h) for (a,b),h in zip(path,hs)],14)
    def H(x,y): 
        d=min(((x-p[0])**2+(y-p[1])**2,p[2]) for p in sp); return (d[1]-.35)*math.exp(-d[0]*.16)+.6*math.exp(-d[0]*.03)*0+ .045*y
    ground(gm,0,.45,.35,size=44,res=150,y0=-5,fn=H)
    for i in range(len(sp)-1):
        a,b=Vector(sp[i]),Vector(sp[i+1]); d=b-a; L=Vector((d.x,d.y,0)).length; ang=math.degrees(math.atan2(d.y,d.x)); c=(a+b)/2; pit=-math.degrees(math.atan2(d.z,L)); box((c.x,c.y,c.z-.1),(d.length*1.12,.62,.95),st,(0,pit,ang),bevel=.01)
        n=Vector((-d.y,d.x,0)).normalized()
        for s in(-1,1):
            for k in(.25,.75): q=a+d*k+n*s*.29; box((q.x,q.y,q.z+.45),(d.length*.27,.09,.2),st,(0,pit,ang),bevel=.008)
    for i in(20,52,82,108):
        p=sp[min(i,len(sp)-1)]; s=1.0; box((p[0],p[1],p[2]+.35),(1.05,1.05,1.8),st,(0,0,20),bevel=.02); 
        for sx in(-1,1):
            for sy in(-1,0,1): box((p[0]+sx*.47,p[1]+sy*.4,p[2]+1.35),(.12,.2,.22),st,(0,0,20),bevel=.01); box((p[0]+sy*.4,p[1]+sx*.47,p[2]+1.35),(.2,.12,.22),st,(0,0,20),bevel=.01)
        for k in(-.25,.25): box((p[0]+k,p[1]-.53,p[2]+.65),(.2,.05,.3),mat("#5b3a1c"),(0,0,20),bevel=.02)
    for y,x,h,w,c in((26,-6,9,9,"#d9a963"),(30,5,11,10,"#e3b670"),(38,-1,13,13,"#efc784")): peak(x,y,h,w,mat(c,rough=1),y,z=-1)
    mist(22,3.4,5,"#ffe9b8",.8,60); mist(13,2.2,3.5,"#fff0c9",.45,60)
if __name__=="__main__":
    for k in sys.argv[1:]:
        reset(); globals()[k](); shot("p_"+k,32,.8)
