"""شخصيات المسار بأجساد بشرية من MakeHuman (رخصة CC0)، بأعمارها، ولباسها وغطاء رأسها يُفصّلان هنا على الجسد.
python tools/walkers9.py OUT MH [شخصية,شخصية] [لقطات]   وMH مجلد فيه base.obj وdefault.mhskel وdefault_weights.mhw وtargets/
الثوب والبشرة رماديان، ولونهما يُضاف في التطبيق من القناع. BACK=1 من خلفه."""
import sys,os,json,re
import numpy as np
A=sys.argv; OUT,MH=A[1],A[2]; sys.argv=['w',OUT,(A[3] if len(A)>3 else '')]+A[4:5]
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'walkers.py')).read(); head,loop=src.split('for name in V:\n',1); head=head.replace('W,H=240,300','W,H=int(os.environ.get("RW",280)),int(os.environ.get("RW",280))*5//4')
exec(head)
from mathutils.bvhtree import BVHTree
# ---------- الجسد ----------
V0=[];G={};g=''
for l in open(MH+'/base.obj'):
    if l.startswith('v '): V0.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): g=l.split()[1]; G.setdefault(g,[])
    elif l.startswith('f '): G[g].append([int(x.split('/')[0])-1 for x in l.split()[1:]])
V0=np.array(V0); SK=json.load(open(MH+'/default.mhskel')); WT=json.load(open(MH+'/default_weights.mhw'))['weights']
def tgt(n):
    d=np.zeros_like(V0)
    if not os.path.exists(f'{MH}/targets/{n}.target'): return d
    for l in open(f'{MH}/targets/{n}.target'):
        q=l.split()
        if len(q)==4 and q[0].isdigit(): d[int(q[0])]=[float(x) for x in q[1:]]
    return d
def person(sex,mix,mus='average',wei='average'):
    v=V0.copy()
    for age,k in mix.items():
        for r,q in(('caucasian',.62),('asian',.16),('african',.22)): v+=tgt(f'{r}-{sex}-{age}')*q*k
        v+=tgt(f'universal-{sex}-{age}-{mus}muscle-{wei}weight')*k; v+=tgt(f'proportions/{sex}-{age}-{mus}muscle-{wei}weight-idealproportions')*k*.8
    return np.stack([v[:,2],v[:,0],v[:,1]],1)
AGE={'kid':{'child':.9,'baby':.1},'teen':{'child':.32,'young':.68},'adult':{'young':1},'elder':{'old':.72,'young':.28}}
CACHE={}
def body(name):
    if name not in CACHE:
        v=person('male' if name[0]=='m' else 'female',AGE[name.split('-')[1]]); b=np.unique(np.concatenate([np.array(f) for f in G['body']])); z0,z1=v[b,2].min(),v[b,2].max(); v=(v-[v[b,0].mean(),0,z0])/(z1-z0); hw=HEADW(); nk=v[SK['joints']['head____head']].mean(0); k=1+hw[:,None]*{'kid':.08,'teen':.13,'adult':.17,'elder':.15}[name.split('-')[1]]; v=nk+(v-nk)*k; v/=v[b,2].max(); CACHE[name]=v
    return CACHE[name]
HEADW=lambda:np.clip(sum(wv(b) for b in WT if b in('head','jaw') or any(k in b for k in('levator','oris','orbic','risor','temporal','special','eye','tongue'))),0,1)
CURL=float(os.environ.get('CURL',1))
ORD=[];[ORD.append(b) for b in SK['bones'] if b not in ORD]
def rot(ax,a):
    c,s=math.cos(a),math.sin(a); M=np.eye(4); i,j={'x':(1,2),'y':(2,0),'z':(0,1)}[ax]; M[i,i]=M[j,j]=c; M[i,j]=-s; M[j,i]=s; return M
def rotv(ax,a):
    ax=np.array(ax)/np.linalg.norm(ax); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); M=np.eye(4); M[:3,:3]=np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K; return M
def pose(v,R):
    J={k:v[x].mean(0) for k,x in SK['joints'].items()}; Gm={}
    def g(b):
        if b in Gm: return Gm[b]
        p=SK['bones'][b]['parent']; P=g(p) if p else np.eye(4); M=P
        if b in R:
            h=J[SK['bones'][b]['head']]; T=np.eye(4);T[:3,3]=h; U=np.eye(4);U[:3,3]=-h; M=P@T@R[b]@U
        Gm[b]=M; return M
    o=np.zeros_like(v); w=np.zeros(len(v)); h=np.c_[v,np.ones(len(v))]
    for b,x in WT.items():
        if not x: continue
        i=np.array([a for a,_ in x]); k=np.array([c for _,c in x]); M=g(b); o[i]+=(h[i]@M.T)[:,:3]*k[:,None]; w[i]+=k
    ok=w>1e-6; o[ok]/=w[ok][:,None]; o[~ok]=v[~ok]; return o,{k:(np.r_[p,1]@np.eye(4)) for k,p in J.items()},Gm
def normals(v,F):
    n=np.zeros_like(v); f=np.array([x if len(x)==4 else x+[x[0]] for x in F]); q=np.cross(v[f[:,2]]-v[f[:,0]],v[f[:,3]]-v[f[:,1]])
    for i in range(4): np.add.at(n,f[:,i],q)
    return n/np.maximum(1e-9,np.linalg.norm(n,axis=1))[:,None]
def part(n,v,F,m,off=0,smooth=0,sub=1,col=None,thick=0,N=None):
    F=[list(f) for f in F]; u=np.unique(np.concatenate([np.array(f) for f in F])); mp=-np.ones(len(v),int); mp[u]=range(len(u)); p=v[u].copy()
    if np.ndim(off) or off: p+=(normals(v,F) if N is None else N)[u]*(off[u][:,None] if np.ndim(off) else off)
    f2=[[int(mp[i]) for i in f] for f in F]
    if smooth:
        e=np.array([(f[i],f[(i+1)%len(f)]) for f in f2 for i in range(len(f))]); e=np.r_[e,e[:,::-1]]; d=np.bincount(e[:,0],minlength=len(p))[:,None]
        for _ in range(smooth): s=np.zeros_like(p); np.add.at(s,e[:,0],p[e[:,1]]); p=p*.5+.5*s/d
    o=mesh(n,[tuple(x) for x in p],f2,m,sub)
    if thick: t=o.modifiers.new('t','SOLIDIFY'); t.thickness=thick; t.offset=-1
    if col is not None:
        a=o.data.color_attributes.new('c','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[col[u],np.ones(len(u))].astype('f').ravel())
    return o
def vmat(n,r,ss=0):
    m=mat(n,(1,1,1),r); t=m.node_tree; a=t.nodes.new('ShaderNodeVertexColor'); a.layer_name='c'; b=t.nodes['Principled BSDF']; t.links.new(a.outputs[0],b.inputs['Base Color'])
    if ss: b.inputs['Subsurface Weight'].default_value=ss; b.inputs['Subsurface Radius'].default_value=(.012,.005,.003); b.inputs['Subsurface Scale'].default_value=1
    M[n]=m
vmat('face',.5,.12); vmat('eyeb',.12); F['face']=F['skin']
M['hair']=mat('hair',(.022,.014,.010),.42); M['shirt2']=mat('shirt2',(.9,.9,.88),.8); M['dark']=mat('dark',(.045,.055,.085),.85,.2); M['sole']=mat('sole',(.75,.73,.7),.7); M['shoe']=mat('shoe',(.11,.052,.026),.4)
def noisy(m,sc,st):
    t=m.node_tree; n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=3; co=t.nodes.new('ShaderNodeTexCoord'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,.35); t.links.new(co.outputs['Object'],mp.inputs[0]); t.links.new(mp.outputs[0],n.inputs[0]); b=t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=st; b.inputs['Distance'].default_value=.01; t.links.new(n.outputs[0],b.inputs['Height']); t.links.new(b.outputs[0],t.nodes['Principled BSDF'].inputs['Normal'])
noisy(M['hair'],70,.9); noisy(M['grey'],70,.7); noisy(M['cloth'],9,.35); noisy(M['ivory'],9,.3); noisy(M['white'],9,.3)
# ---------- القماش: مقاطع أفقية محدبة حول الجسد، تتدلى من أوسع ما فوقها ----------
TH=np.linspace(0,2*math.pi,96,endpoint=False); DN=np.stack([np.cos(TH),np.sin(TH)],1)
def smooth1(a,k,ax=0,wrap=False):
    for _ in range(k): p=np.roll(a,1,ax); q=np.roll(a,-1,ax); b=(a*2+p+q)/4; 
    return a if k==0 else _sm(a,k,ax,wrap)
def _sm(a,k,ax,wrap):
    a=a.copy()
    for _ in range(k):
        if wrap: a=(a*2+np.roll(a,1,ax)+np.roll(a,-1,ax))/4
        else: b=np.concatenate([a[:1],a,a[-1:]],0); a=(b[1:-1]*2+b[:-2]+b[2:])/4
    return a
def slices(P,zs,band):
    """دالة الارتكاز لكل مقطع: أبعد نقطة في كل اتجاه"""
    h=np.full((len(zs),96),np.nan)
    for i,z in enumerate(zs):
        q=P[abs(P[:,2]-z)<band]
        if len(q)>3: h[i]=(q[:,:2]@DN.T).max(0)
    for j in range(96):
        ok=~np.isnan(h[:,j]); h[:,j]=np.interp(-np.array(zs),-np.array(zs)[ok],h[ok,j])
    return h
def tube(h,zs,m,n='r',cut=None,fold=0,nf=11,seed=0,thick=.004,sub=1,f0=0.):
    d=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*(TH[1]-TH[0])); k=np.clip((np.arange(len(zs))/(len(zs)-1)-f0)/(1-f0),0,1)[:,None]; w=1+fold*k**1.2*(np.sin(TH*nf+seed+k*1.5)+.6*np.sin(TH*(nf*2-5)+seed*2-k*2))
    x=(h*DN[:,0]-d*DN[:,1]*.9)*w; y=(h*DN[:,1]+d*DN[:,0]*.9)*w; vs=[(x[i,j],y[i,j],zs[i]) for i in range(len(zs)) for j in range(96)]; fs=[]
    for i in range(len(zs)-1):
        for j in range(96):
            f=(i*96+j,(i+1)*96+j,(i+1)*96+(j+1)%96,i*96+(j+1)%96)
            if cut is None or not cut(np.mean([vs[q] for q in f],0)): fs.append(f)
    o=mesh(n,vs,fs,m); 
    if cut is not None: b=o.modifiers.new('sm','SMOOTH'); b.factor=.5; b.iterations=6
    t=o.modifiers.new('t','SOLIDIFY'); t.thickness=thick; t.offset=-1; u=o.modifiers.new('s','SUBSURF'); u.levels=u.render_levels=sub; return o
def drape(h,keep=.999):
    h=h.copy()
    for i in range(1,len(h)): h[i]=np.maximum(h[i],h[i-1]*keep)
    return h
def build(name,fr):
    _,_,fit,hd,age,cane=V[name]; fem=name[0]=='f'; stg=name.split('-')[1]; kid=stg=='kid'; v0=body(name)
    walk=fr<10; ph=2*math.pi*fr/10 if walk else 0; cheer=fr==11; long=fit!='shirt'; st=(.44 if not long else .31)*(.62 if cane else 1)*(1 if walk else 0)
    R={}; lean=(.03 if walk else 0)+(.16 if cane else 0); R['spine03']=rot('y',lean); R['neck01']=rot('y',-lean*.55); R['head']=rot('y',-lean*.25 if not cheer else -.10)
    tw=math.sin(ph)*.10 if walk else 0; R['spine02']=rot('z',-tw); R['neck02']=rot('z',tw)
    for s,S_,p in((1,'L',ph),(-1,'R',ph+math.pi)):
        a=math.sin(p)*st; kn=max(0,math.sin(p+math.pi*.60))*(.95 if not long else .7)*(1 if walk else 0)+(.05 if walk else .02); R['upperleg01.'+S_]=rot('y',-a); R['lowerleg01.'+S_]=rot('y',kn); R['foot.'+S_]=rot('y',(a-kn)*.55+(max(0,-math.sin(p))*.12 if walk else 0))
        b=math.sin(p+math.pi)*.46*(1 if walk else 0)*(.75 if long else 1); dn=.72; E=-.34+max(0,b)*.9
        if cheer and s>0: R['clavicle.'+S_]=rot('x',s*.10); R['upperarm01.'+S_]=rot('y',-.25)@rot('x',s*(1.15 if not cane else .7)); R['lowerarm01.'+S_]=rot('x',s*.30)@rot('y',-.35)
        elif cane and s<0: R['upperarm01.'+S_]=rot('y',-.45)@rot('x',-s*.62); R['lowerarm01.'+S_]=rot('y',-.85)
        else: R['upperarm01.'+S_]=rot('y',-b-.04)@rot('x',-s*dn); R['lowerarm01.'+S_]=rot('y',-E)
    for s,S_ in((1,'L'),(-1,'R')):
        jv=lambda k:v0[SK['joints'][k]].mean(0); w0,e0=jv(f'wrist.{S_}____head'),jv(f'lowerarm01.{S_}____head'); ax=w0-e0; R['lowerarm02.'+S_]=rotv(ax,s*.75); R['wrist.'+S_]=rotv(ax,s*.55)
        m2,m4=jv(f'metacarpal1.{S_}____tail'),jv(f'metacarpal4.{S_}____tail'); cr=(m4-m2)
        for f in range(2,6):
            for q in(1,2,3): R[f'finger{f}-{q}.{S_}']=rotv(cr,s*CURL*(.30+.05*f)*(2.4 if cane and s<0 and not cheer else .35 if cheer else 1))
    v,J,Gm=pose(v0,R); ft=np.unique(np.concatenate([np.array(f) for f in G['body']])); v[:,2]-=v[ft,2].min()-.006; dz=-(0)
    if cheer: v[:,2]+=.02
    Wb=lambda *bs:sum((lambda a:a)(wv(b)) for b in bs)
    hdw=wv('head')+wv('jaw')+sum(wv(b) for b in WT if any(k in b for k in('levator','oris','orbic','risor','temporal','special','eye','tongue'))); arm=sum(wv(b+s) for b in('upperarm01','upperarm02','lowerarm01','lowerarm02','wrist') for s in('.L','.R'))+hand; 
    BF=G['body']; N=normals(v,BF+G['helper-tights']); ank=.062
    # الرأس: مركزه وحجمه
    hv=np.array([i for i in ft if hdw[i]>.9]); lo,hi=v[hv].min(0),v[hv].max(0); el=np.array(sorted({i for f in G['helper-l-eye'] for i in f})); er=np.array(sorted({i for f in G['helper-r-eye'] for i in f})); eL,eR=v[el].mean(0),v[er].mean(0); ez=(eL[2]+eR[2])/2; top=hi[2]; chin=ez-(top-ez)*(.93 if not kid else .82); hw=(top-chin)/2; C=np.array([lo[0]+(hi[0]-lo[0])*.46,(eL[1]+eR[1])/2,(top+chin)/2+hw*.12])
    # ---- البشرة: الوجه والكفان والرقبة ----
    col=np.full((len(v),3),.74); mo=v0[SK['joints']['oris05____head']].mean(0) if 'oris05____head' in SK['joints'] else None; ob=sum(wv(b) for b in WT if re.match(r'oris0[1-7]',b)); 
    lip=LIPS(name); col[lip]=(.66,.44,.42) if fem else (.66,.52,.49); ck=np.exp(-(((v[:,1]-C[1]).__abs__()-hw*.42)**2+(v[:,2]-(ez-hw*.42))**2)/(hw*.22)**2)*(v[:,0]>C[0]+hw*.3); col*=1-np.outer(ck*(.16 if fem or kid else .07),(0,.55,.5))
    if age==2 or cane: pass
    zt=v[:,2]; sk=[f for f in BF if all(hdw[i]>.02 or wv('neck03')[i]+wv('neck02')[i]+wv('neck01')[i]>.35 for i in f) or all(hand[i]+wv('wrist.L')[i]+wv('wrist.R')[i]>.55 for i in f)]; part('skin',v,sk,'face',col=col,sub=1)
    # ---- العينان ----
    for c,ix in((eL,el),(eR,er)):
        r=(v[ix].max(0)-v[ix].min(0)).max()/2; n=40; vs=[];fs=[];cc=[]
        for i in range(25):
            a=math.pi*i/24
            for j in range(n): b=2*math.pi*j/n; vs.append((c[0]+math.cos(a)*r*(1.0+.05*(a<.5)),c[1]+math.sin(a)*math.cos(b)*r,c[2]+math.sin(a)*math.sin(b)*r)); cc.append((.008,.006,.006) if a<.24 else (.10,.045,.018) if a<.56 else (.02,.012,.01) if a<.64 else (.80,.78,.76))
        for i in range(24):
            for j in range(n): fs.append((i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n))
        o=mesh('e',vs,fs,'eyeb'); a=o.data.color_attributes.new('c','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[np.array(cc),np.ones(len(cc))].astype('f').ravel())
    for g_ in('helper-l-eyelashes-1','helper-l-eyelashes-2','helper-r-eyelashes-1','helper-r-eyelashes-2'): part('l',v,G[g_],'black',sub=0)
    # ---- سطح الرأس كدالة اتجاه، منه الحاجبان واللحية والشعر ----
    bv=BVHTree.FromPolygons([tuple(x) for x in v],[tuple(f) for f in sk]); 
    def hit(y,z):
        h=bv.ray_cast(Vector((C[0]+1,y,z)),Vector((-1,0,0))); return np.array(h[0]) if h[0] is not None else np.array((C[0]+hw*.7,y,z))
    for c,s in((eL,1),(eR,-1)):
        w=hw*(.26 if not kid else .24); pts=[hit(c[1]+s*q*w,c[2]+hw*(k if not kid else k+.02))+(.0012,0,0) for q,k in((-.72,.235),(-.25,.270),(.35,.290),(1.05,.225))]; t=hw*(.020 if fem or kid else .030); limb([tuple(p) for p in pts],[t,t*1.05,t*.85,t*.35],'grey' if age==2 or name=='f-elder' else 'hair',12)
    def shell(mask,thick,m,nm='h',nu=84,nv=56,sm=3,outer=True):
        """قشرة حول الرأس: من كل اتجاه إلى سطحه، ثم سماكة تخف عند الحافة"""
        U=np.linspace(0,2*math.pi,nu,endpoint=False); Q=np.linspace(.02,math.pi-.25,nv); r=np.zeros((nv,nu)); 
        for i,q in enumerate(Q):
            for j,u in enumerate(U):
                d=Vector((math.sin(q)*math.cos(u),math.sin(q)*math.sin(u),math.cos(q))); far=C+np.array(d)*.5; h=bv.ray_cast(Vector(far),-d); r[i,j]=(Vector(far)-h[0]).length if h[0] is not None else .5; r[i,j]=.5-r[i,j]
        r=np.clip(r,hw*.5,hw*1.35)
        for _ in range(sm): r=np.minimum(r,_sm(_sm(r,2,1,True),1,0,False)+hw*.03)
        k=np.array([[mask(q,u) for u in U] for q in Q]); k=_sm(_sm(k,2,1,True),2,0,False); t=np.array([[thick(q,u) for u in U] for q in Q]); rr=r+np.where(k>.02,t*np.clip(k*1.6,0,1)**.5,-hw*.06); vs=[];fs=[]
        for i,q in enumerate(Q):
            for j,u in enumerate(U): vs.append(tuple(C+rr[i,j]*np.array((math.sin(q)*math.cos(u),math.sin(q)*math.sin(u),math.cos(q)))))
        for i in range(nv-1):
            for j in range(nu):
                if max(k[i,j],k[i+1,j],k[i,(j+1)%nu],k[i+1,(j+1)%nu])>.02: fs.append((i*nu+j,(i+1)*nu+j,(i+1)*nu+(j+1)%nu,i*nu+(j+1)%nu))
        return mesh(nm,vs,fs,m,1)
    wr=lambda u:(u+math.pi)%(2*math.pi)-math.pi; ss=lambda a,b,x:float(np.clip((x-a)/(b-a),0,1))
    if hd in('hair','cap','shemagh') :
        def hm(q,u):
            a=abs(wr(u)); line=np.interp(a,[0,.55,.95,1.18,1.5,2.0,2.5,3.15],[.92,.90,1.02,1.50,1.72,2.02,2.12,2.15]); return ss(line+.05,line-.05,q)
        if hd=='hair':
            def ht(q,u):
                a=wr(u); f=math.cos(a); tp=ss(1.35,.35,q); return hw*(.07+tp*(.20 if not kid else .17)+.13*tp*ss(.1,1,f)*(1+.35*math.sin(a*1.0+.9))+.010*math.sin(u*9+q*6)+.006*math.sin(u*17-q*9))
            shell(hm,ht,'hair')
        elif hd=='cap':
            shell(hm,lambda q,u:hw*.05,'hair'); shell(lambda q,u:ss(1.16,1.12,q+.10*math.cos(wr(u))),lambda q,u:hw*(.13+.03*ss(.5,.2,q)),'shirt2')
    if age and not fem:
        def bm(q,u):
            a=abs(wr(u)); z=math.cos(q); up=np.interp(a,[0,.28,.42,.75,1.05,1.3],[-.56,-.56,-.52,-.50,-.22,.12]); mouth=(a<.30 and z>-.60); return 0 if a>1.38 or mouth or z<np.interp(a,[0,.5,.8,1.2],[-1,-.93,-.72,-.42]) else ss(up+.03,up-.05,z)
        shell(bm,lambda q,u:hw*((.030 if age==1 else .055)+(.035 if age==1 else .16)*ss(-.55,-.85,math.cos(q))*ss(1.1,.2,abs(wr(u)))),'hair' if age==1 else 'grey','bd',sm=0,nu=110,nv=76)
        mz=float(v[lip][:,2].max()); cy=C[1]; pts=[hit(cy+q*hw,mz+hw*k)+(.0015,0,0) for q,k in((-.27,-.05),(-.15,.055),(0,.075),(.15,.055),(.27,-.05))]; limb([tuple(p) for p in pts],[hw*.026,hw*.044,hw*.036,hw*.044,hw*.026],'hair' if age==1 else 'grey',12)
    # ---- اللباس ----
    TF=G['helper-tights']; tn=normals(v,TF); hip=v[SK['joints']['upperleg01.L____head']].mean(0)[2]; sh=v[SK['joints']['upperarm01.L____head']].mean(0)[2]; uz=v0[:,2]; hipr=v0[SK['joints']['upperleg01.L____head']].mean(0)[2]; wri=v0[SK['joints']['wrist.L____head']].mean(0); tv=np.array(sorted({i for f in TF for i in f}))
    upper=[f for f in TF if all(uz[i]>hipr-.01 or arm[i]>.5 for i in f) and all(hand[i]<.15 for i in f)]
    off=np.full(len(v),.010 if fit=='shirt' else .013); off+=arm.clip(0,1)*(.007 if fit=='shirt' else .012 if fit!='abaya' else .020)
    part('top',v,upper,'cloth',off=off,smooth=5 if not fem else 9,sub=1,thick=.004,N=tn)
    tor=np.array([i for i in tv if arm[i]<.35 and uz[i]<sh]); legs=np.array([i for i in tv if uz[i]<hipr+.02 and arm[i]<.2]); leg2=np.r_[legs,[i for i in ft if uz[i]<.10]]
    ar=sh-(.055 if not kid else .05)
    if fit=='shirt':
        zs=np.linspace(ar,hip-.055,26); h=slices(v[tor],zs,.014); h=_sm(_sm(drape(h,.985),4,0,False),3,1,True)+.016; h[:9]-=(np.linspace(1,0,9)**1.5*.020)[:,None]; tube(h,zs,'cloth',fold=.012,nf=5,seed=1)
        low=[f for f in TF if all(uz[i]<hipr+.035 and arm[i]<.2 for i in f) and all(uz[i]>.030 for i in f)]; part('pants',v,low,'dark',off=.011,smooth=4,sub=1,thick=.004,N=tn)
        nk=v[SK['joints']['neck01____head']].mean(0)
    else:
        bot={'thobe':.045,'dress':.05,'abaya':.03}[fit]; zs=np.linspace(ar,bot,54); P=np.r_[v[tor],v[leg2]]; h=slices(P,zs,.016); wa=.9975 if fit=='thobe' else 1.0015 if fit=='dress' else 1.004; h=drape(h,wa); h=_sm(_sm(h,7,0,False),4,1,True)+(.016 if fit!='abaya' else .020)
        if fit=='dress':
            wz=hip+.085; h-=(.014*np.exp(-((np.array(zs)-wz)/.05)**2))[:,None]
        h[:12]-=(np.linspace(1,0,12)**1.5*.024)[:,None]; tube(h,zs,'cloth',fold={'thobe':.020,'dress':.045,'abaya':.050}[fit],nf={'thobe':7,'dress':11,'abaya':10}[fit],seed=2+math.sin(ph)*.35,f0=.25,thick=.005)
    if hd!='hijab':
        nz=v[SK['joints']['neck02____head']].mean(0); P=v[np.array([i for i in ft if (wv('neck01')+wv('neck02')+wv('neck03'))[i]>.3])]; zs=np.linspace(nz[2]-.004,nz[2]-.040,7); h=_sm(slices(P,zs,.010),2,1,True)+np.linspace(.006,.016,7)[:,None]; tube(h,zs,'cloth',thick=.004)
    # ---- الحذاء ----
    fo=wv('foot.L')+wv('foot.R')+toe; sf=[f for f in BF if all(fo[i]>.25 and uz[i]<.055 for i in f)]
    for s in(1,-1):
        import bmesh
        q=np.array(sorted({i for f in sf if v0[f[0],1]*s>0 for i in f})); n_=normals(v,BF); P=v[q]+n_[q]*.006; bm_=bmesh.new(); [bm_.verts.new(tuple(x)) for x in P]; bmesh.ops.convex_hull(bm_,input=bm_.verts); me=bpy.data.meshes.new('sh'); bm_.to_mesh(me); bm_.free(); me.materials.append(M['shoe']); me['m']='shoe'; o=bpy.data.objects.new('sh',me); S.collection.objects.link(o); objs.append(o)
        k=o.modifiers.new('r','REMESH'); k.mode='VOXEL'; k.voxel_size=.0045; k.use_smooth_shade=True; k=o.modifiers.new('m','SMOOTH'); k.factor=.5; k.iterations=7
    # ---- العصا ----
    if cane and not cheer:
        hnd=np.array([i for i in ft if hand[i]>.6 and v0[i,1]<0]); g=Vector(v[hnd].mean(0)); b=Vector((g.x+.035+(math.sin(ph)*.03 if walk else 0),g.y,.0)); limb([g+Vector((-.035,0,.018)),g+Vector((.0,0,.028)),g+Vector((.018,0,.0)),b],[.0085,.0085,.0085,.007],'wood')
    # ---- الحجاب والشماغ ----
    if hd=='hijab':
        bz=sh-(.045 if not kid else .035); cb=chin-hw*.10; zs=np.r_[np.linspace(top+.006,C[2],26),np.linspace(C[2],cb,14)[1:],np.linspace(cb,bz,22)[1:]]; ax=C[0]*DN[:,0]; nk=np.array([i for i in ft if (wv('neck01')+wv('neck02')+wv('neck03'))[i]>.3]); H=slices(v[hv],zs,.007); B=slices(np.r_[v[nk],v[np.array([i for i in tv if arm[i]<(.6 if not cheer else .2) and uz[i]>hipr+.1])]],zs,.008); w0=H[25]-ax; h=H.copy()
        for i,z in enumerate(zs):
            if z>C[2]: k=(z-C[2])/(top+.006-C[2]); h[i]=ax+np.maximum(H[i]-ax,0)*(1-.0*k)+.010
            else:
                k=np.clip((C[2]-z)/(C[2]-cb),0,1); d=np.clip((cb-z)/(cb-bz),0,1); g_=ax+w0*(1-.10*k-.13*min(1,d*2.2)); h[i]=np.maximum(np.maximum(H[i] if z>cb else -9,g_),B[i] if z<cb+.005 else -9)+.010+.012*d
        h=_sm(_sm(h,2,0,False),3,1,True); h[0]=ax+.002; h[1]=ax+(h[2]-ax)*.62
        fy=hw*(.70 if not kid else .74); z1,z0_=ez+hw*.56,chin+hw*.03; fz=(z1+z0_)/2; fh=(z1-z0_)/2
        cut=lambda p:p[0]>C[0]+hw*.10 and ((p[1]-C[1])/fy)**2+((p[2]-fz)/fh)**2<1
        tube(h,list(zs),'ivory','hj',cut=cut,fold=.020,nf=6,seed=1,thick=.0035,f0=.55)
    if hd=='shemagh':
        bz=sh-.05; zs=np.r_[np.linspace(top+.004,C[2],20),np.linspace(C[2],bz,30)[1:]]; h=slices(v[hv],zs,.010); ax=C[0]*DN[:,0]; 
        for i,z in enumerate(zs):
            if z<C[2]: k=(C[2]-z)/(C[2]-bz); h[i]=ax+(h[19]-ax)*(1+.10*k)+np.abs(DN[:,1])*hw*.62*k**1.3
        h=_sm(_sm(h,2,0,False),3,1,True)+.014; h[0]=ax+.004
        cut=lambda p:p[0]>C[0]+hw*.05 and p[2]<ez+hw*.44 and abs(p[1]-C[1])<hw*(.66+.25*max(0,(chin-p[2])/hw))
        tube(h,list(zs),'white','sg',cut=cut,fold=.035,nf=9,seed=.5,thick=.006,f0=.45)
        for z in(.60,.71):
            zz=C[2]+hw*z-hw*.05; i=int(np.argmin(abs(zs-zz))); rx=min(hw*1.12,(h[i][0]+h[i][48])/2); bb=min(hw*.95,(h[i][24]+h[i][72])/2); ring(Vector(((h[i][0]-h[i][48])/2,C[1],zz)),rx+.001,bb+.001,hw*.050,'black')
_w={}
def wv(b):
    if b not in _w:
        a=np.zeros(len(V0)); x=WT.get(b) or []
        for i,k in x: a[i]=k
        _w[b]=a
    return _w[b]
hand=sum(wv(b) for b in WT if 'finger' in b or 'metacarpal' in b); toe=sum(wv(b) for b in WT if 'toe' in b)
_l={}
def LIPS(name):
    """حدود الشفتين: ما حول خط الفم"""
    if name not in _l:
        v=body(name); J=SK['joints']; ks=[k for k in J if re.match(r'oris0\d.*____tail',k)]; P=np.array([v[J[k]].mean(0) for k in ks]); y0,y1=P[:,1].min(),P[:,1].max(); z0,z1=P[:,2].min(),P[:,2].max(); cy,cz=0,(z0+z1)/2; x0=P[:,0].max(); b=np.unique(np.concatenate([np.array(f) for f in G['body']])); e=((v[b,1]-cy)/((y1-y0)/2*.92))**2+((v[b,2]-cz)/((z1-z0)/2*.80))**2; _l[name]=b[(e<1)&(v[b,0]>x0-.03)]
    return _l[name]
exec('for name in V:\n'+loop)
