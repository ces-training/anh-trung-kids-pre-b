import json,numpy as np,glob,scipy.fft as sf
from multiprocessing import Pool
from scipy.signal import resample_poly,butter,sosfilt
I=json.load(open('am.json'));A=np.memmap('am.raw',np.int16,'r');SOS=butter(4,1500,'hp',fs=24000,output='sos')
T=[sosfilt(SOS,np.load(f)[-3840:]) for f in ()] or [sosfilt(SOS,x) for x in np.load(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'mau_ret.npz'))['T']];T=np.array([t/np.linalg.norm(t) for t in T])
C=T@T.T
D=[];con=list(range(len(T)))
while len(D)<3 and con:
    c=C[np.ix_(con,con)];i=int((c>.7).sum(1).argmax());g=c[i]>.7;D.append((T[con][g].mean(0),int(g.sum())));con=[k for k,o in zip(con,g) if not o]
M=[]
for d,_ in D[:2]:
    for q,(u,v) in {'1':(1,1),'1.15':(20,23)}.items():
        x=resample_poly(d,u,v) if u!=v else d
        for s,e,t in ((0,960,'d'),(1680,3840,'c')):
            y=x[int(s*u/v):int(e*u/v)];M.append((q,t,(y/np.linalg.norm(y)).astype(np.float32)))
def lam(h):
    o,n=I[h];b={}
    z=np.r_[np.zeros(300),np.array(A[o:o+n],np.float64)/32768,np.zeros(1500)];z=sosfilt(SOS,z).astype(np.float32)
    for s in range(0,len(z),120000):
        w=z[s:s+124000]
        if len(w)<2500:continue
        N=sf.next_fast_len(len(w)+2400,True);Z=sf.rfft(w,N);E=np.r_[0,np.cumsum(w.astype(np.float64)**2)]
        for q,t,y in M:
            L=len(y);c=sf.irfft(Z*sf.rfft(y[::-1],N),N)[L-1:len(w)];e=E[L:]-E[:-L];r=np.where(e/L>1e-6,abs(c)/np.sqrt(e+1e-9),0);k=int(r.argmax())
            if r[k]>b.get(t,(0,))[0]:b[t]=(round(float(r[k]),3),q,round((k+s-300)/24000,3),round(n/24000,2),round(10*np.log10(e[k]/L+1e-12)))
    return h,b
if __name__=='__main__':
    print([k for _,k in D],len(T))
    with Pool(2) as P:K=dict(P.imap_unordered(lam,list(I),chunksize=50))
    json.dump(K,open('khop2.json','w'));TT=json.load(open('tep.json'))
    for t in 'dc':print(t,np.histogram([x.get(t,(0,))[0] for x in K.values()],bins=np.arange(0,1.05,.05))[0])
    for h,x in sorted(K.items(),key=lambda a:-max(a[1].get('c',(0,))[0],a[1].get('d',(0,))[0]))[:60]:print(x,TT[h][0],[a[0] for a in TT[h]])
