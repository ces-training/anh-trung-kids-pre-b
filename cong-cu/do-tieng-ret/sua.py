import json,os,subprocess,sys,numpy as np,scipy.fft as sf,glob
from multiprocessing import Pool
import khop2 as K2
from scipy.signal import sosfilt
def tim(a):
    """mọi vị trí tiếng rẹt trong a (24k)"""
    z=sosfilt(K2.SOS,np.r_[np.zeros(300),a,np.zeros(2600)]).astype(np.float32);ds=[]
    for s in range(0,len(z),120000):
        w=z[s:s+124000]
        if len(w)<2500:continue
        N=sf.next_fast_len(len(w)+2400,True);Z=sf.rfft(w,N);E=np.r_[0,np.cumsum(w.astype(np.float64)**2)]
        for q,t,y in K2.M:
            if t!='c':continue
            L=len(y);c=sf.irfft(Z*sf.rfft(y[::-1],N),N)[L-1:len(w)];e=E[L:]-E[:-L];r=np.where(e/L>3e-5,abs(c)/np.sqrt(e+1e-9),0)
            while True:
                k=int(r.argmax())
                if r[k]<.28:break
                ds.append((k+s-300,float(r[k]),q));r[max(0,k-3000):k+3000]=0
    # dò bằng mắt phổ: ồn trắng to, hai khối, dài 0,1-0,25 s
    k=len(a)//240
    if k>12:
        x=a[:k*240].reshape(k,240);l=20*np.log10(np.sqrt((x**2).mean(1))+1e-7);sp=np.abs(np.fft.rfft(x*np.hanning(240),axis=1))**2+1e-13
        B=np.stack([10*np.log10(sp[:,p:q].mean(1)) for p,q in ((1,5),(5,10),(10,20),(20,40),(40,80),(80,110))],1);f=np.exp(np.log(sp[:,1:110]).mean(1))/sp[:,1:110].mean(1)
        tr=(B.max(1)-B.min(1)<18)&(l>-30)&(f>.22);i=0
        while i<k:
            if not tr[i]:i+=1;continue
            j=i;c=0
            while j<k and (tr[j:j+5].any()):c+=int(tr[j]);j+=1
            if 8<=c and j-i<=26:ds.append((i*240+1680,.27,'pho'))
            i=j+1
    ds.sort(key=lambda t:-t[1]);o=[]
    for d in ds:
        if all(abs(d[0]-x[0])>2400 for x in o):o.append(d)
    return sorted(o)
W=60
def lv(x):return 10*np.log10(np.mean(x**2)+1e-12) if len(x) else -120
def pham(a,p):
    """đầu, cuối của đoạn rẹt quanh p"""
    F=[(i,lv(a[i:i+W])) for i in range(max(0,p-600),min(len(a),p+3400),W)]
    to=[i for i,l in F if l>-34]
    # cuối: khung to cuối cùng, không vượt khe lặng >40ms
    e=None
    for i in to:
        if i<p-300:continue
        if e is not None and i-e>1440:break
        e=i
    if e is None:return None
    e+=W;s=e-3600
    while s>e-5400 and s>0 and lv(a[max(0,s-W):s])>-46:s-=W
    if s<=e-5400: # tiếng nói dính liền: lấy chỗ năng lượng cao tần nhảy vọt
        d=[lv(np.diff(a[i:i+W+1])) for i in range(max(0,e-5400),e-3360,W)];g=np.diff(d);s=max(0,e-5400)+(int(np.argmax(g))+1)*W
    return s,e
def sua(a,en=True,dai=False):
    a=a.copy();n=dict(ret=0,rot=0,xung=0,ghi=[])
    for p,r,q in tim(a):
        b=pham(a,p)
        if not b:continue
        s,e=b;s0=max(0,s)
        if q=='pho':
            sau=lv(a[e+240:e+1680]);tr_=lv(a[max(0,s0-240):s0]);giua=lv(a[s0+240:e-240])
            if sau>-50 or tr_>-44 or giua<-22 or not .13<(e-s)/24000<.222:n.setdefault('bo',[]).append((round(s0/24000,3),round(tr_),round(sau),round(giua)));continue
        # có tiếng nói sát trước? lùi điểm cắt tới chỗ bắt đầu ồn
        x=a[max(0,s0-240):s0];n['ghi'].append((round(s0/24000,3),round(r,2),round(lv(x),1),round((e-s)/24000,3),q))
        f=min(120,s0);a[s0-f:s0]*=np.linspace(1,0,f) if f else 1
        a[s0:min(len(a),e+360)]=0;n['ret']+=1
    m=len(a)
    # cắt ngang: 2,5 ms trước còn to, ngay sau im hẳn
    k=m//W;l=10*np.log10((a[:k*W].reshape(k,W)**2).mean(1)+1e-10);l=np.r_[l,[-100]*12]
    for i in range(6,k):
        if l[i]<-60 and l[i-1]>-60:
            tr=max(l[i-2],l[i-3]);
            if tr>-38 and l[i+1:i+8].max()<-58 and tr-l[i:i+2].max()>26:
                # tìm mẫu cuối còn tiếng
                j=i*W+W;seg=np.abs(a[(i-3)*W:j]);z=np.where(seg>10**(-50/20))[0]
                if not len(z):continue
                c=(i-3)*W+int(z[-1])+1;F=min(360,c);a[c-F:c]*=.5+.5*np.cos(np.linspace(0,np.pi,F));a[c:c+240]=0;n['rot']+=1
    if m>W and lv(a[-W:])>-38 and lv(a[-120:])>-38:
        F=min(360,m);a[-F:]*=.5+.5*np.cos(np.linspace(0,np.pi,F));n['rot']+=1
    # tạch lẻ rất ngắn, đứng giữa khoảng lặng
    k=m//W;l=10*np.log10((a[:k*W].reshape(k,W)**2).mean(1)+1e-10);l=np.r_[[-100]*24,l,[-100]*24];on=(l>-50).astype(int);d=np.where(np.diff(on)==1)[0]+1;e=np.where(np.diff(on)==-1)[0]+1
    for s,t in zip(d,e):
        if t-s<=2 and l[max(0,s-20):s].max()<-52 and l[t:t+20].max()<-52 and l[s:t].max()>-42:
            cuoi_noi=np.where(l[:s]>-40)[0];cach=(s-cuoi_noi[-1])*2.5 if len(cuoi_noi) else None
            if not dai:
                if cach is None and l[s:t].max()<-38:continue   # trước khi nói, rất nhỏ
                if cach is not None and en and cach<300:continue # có thể là âm bật t, k, p
            i=(s-24-1)*W;a[max(0,i):(t-24+1)*W]=0;n['xung']+=1
    return a,n
T0=json.load(open('tep.json'))
import re
def loai(p):
    b=os.path.basename(p);zhvi=bool(re.search(r'(^|_|\.|-)(zh|vi|vt)(_|\.|-|$)',b));return (not zhvi,'nghe/' in p)
def lam(h):
    o,n=K2.I[h];a=np.array(K2.A[o:o+n],np.float64)/32768;p=T0[h][0][1];b,r=sua(a,*loai(p));return h,r
if __name__=='__main__':
    T=json.load(open('tep.json'))
    H=[h for h in T if not any(a[0]=='x' for a in T[h])]
    with Pool(4) as P:R=dict(P.imap_unordered(lam,H,chunksize=30))
    json.dump(R,open('ke.json','w'));import collections
    for t in('ret','rot','xung'):
        c=collections.Counter();s=collections.Counter()
        for h,x in R.items():
            if x[t]:p=T[h][0][0]+'/'+'/'.join(T[h][0][1].split('/')[:-1]);c[p]+=1;s[p]+=x[t]
        print(t,sum(c.values()),'tệp',sum(s.values()),'chỗ');[print('   ',a,b,s[a]) for a,b in c.most_common(22)]
    g=[(q[2],q,T[h][0][1]) for h,x in R.items() for q in x['ghi']];g.sort(reverse=True);print('mức ngay trước chỗ cắt',np.histogram([x[0] for x in g],bins=[-130,-70,-60,-50,-40,-35,-30,-20,0]));print(*g[:15],sep='\n')
    from anh import ve
    v=[(h,q) for h,x in R.items() for q in x['ghi'] if q[4]=='pho'];w=[t for t in v if 'nghe/audio' not in T[t[0]][0][1]];print('pho',len(v),'ngoài nghe',[(T[h][0][1],q) for h,q in w])
    v=w[:16]+[t for t in v if t not in w][::max(1,len(v)//32)];ve([(h,q[0]-.3,q[0]+.35,T[h][0][1]+str(q[:2])) for h,q in v[:48]],'a_pho.png',8)
    b=[(h,q) for h,x in R.items() for q in x.get('bo',[]) if 'nghe/audio' in T[h][0][1]];print('bỏ qua trong nghe',len(b));ve([(h,q[0]-.3,q[0]+.35,T[h][0][1]+str(q)) for h,q in b[::max(1,len(b)//48)][:48]],'a_bo.png',8)
    print('độ khớp',np.histogram([x[1][1] for x in g],bins=np.arange(.25,.7,.03)))
