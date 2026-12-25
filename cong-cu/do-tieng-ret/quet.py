import sys,os,subprocess,hashlib,numpy as np,json
from multiprocessing import Pool
def doc(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','24000','-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32)
W=240
def dac(a):
    n=len(a)//W
    if n<3:return None
    x=a[:n*W].reshape(n,W);l=20*np.log10(np.sqrt((x**2).mean(1))+1e-7)
    s=np.abs(np.fft.rfft(x*np.hanning(W),axis=1))**2+1e-13
    B=np.stack([10*np.log10(s[:,p:q].mean(1)) for p,q in ((1,5),(5,10),(10,20),(20,40),(40,80),(80,110))],1)
    f=np.exp(np.log(s[:,1:110]).mean(1))/s[:,1:110].mean(1)
    return l,B,f
def lam(t):
    h,p=t
    try:
        a=doc(p)
        if len(a)<800:return h,dict(loi=1,dai=len(a)/24000)
        l,B,f=dac(a)
        pk=float(abs(a).max());ref=np.percentile(l[l>-45],80) if (l>-45).any() else -60
        # ồn trắng: mọi dải chênh nhau ít, to
        tr=(B.max(1)-B.min(1)<16)&(l>-34)&(f>.25)
        runs=[];d=None
        for i,v in enumerate(list(tr)+[False]):
            if v and d is None:d=i
            if not v and d is not None:runs.append((d,i,round(float(l[d:i].max()),1)));d=None
        # bước nhảy (click)
        df=np.abs(np.diff(a));j=int(df.argmax())
        return h,dict(dai=round(len(a)/24000,3),dinh=round(pk,3),muc=round(float(ref),1),runs=runs,cuoi=round(20*np.log10(float(np.sqrt((a[-120:]**2).mean()))+1e-7),1),cuoi_s=round(float(abs(a[-24:]).max()),3),dau=round(20*np.log10(float(np.sqrt((a[:120]**2).mean()))+1e-7),1),lcuoi=[int(x) for x in l[-40:]])
    except Exception as e:return h,dict(loi=str(e))
if __name__=='__main__':
    ds={};tep={}
    for k in ('goc','off','canopy','tuhoc','preb'):
        g=f'kho/{k}' if k!='preb' else '/home/claude/ces-training/preb'
        for r,d,fs in os.walk(g):
            if '.git' in r:continue
            for x in fs:
                if x.lower().endswith(('.mp3','.m4a','.wav','.ogg')):
                    p=os.path.join(r,x);h=hashlib.sha1(open(p,'rb').read()).hexdigest();ds.setdefault(h,p);tep.setdefault(h,[]).append([k,os.path.relpath(p,g)])
    print(len(ds),{k:sum(1 for v in tep.values() for a in v if a[0]==k) for k in ('goc','off','canopy','tuhoc','preb')},flush=True)
    json.dump(tep,open('tep.json','w'),ensure_ascii=False)
    with Pool(4) as P:kq=dict(P.imap_unordered(lam,ds.items(),chunksize=30))
    json.dump(kq,open('quet.json','w'));print('xong',len(kq),sum('loi' in v for v in kq.values()))
