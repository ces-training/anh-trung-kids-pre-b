import json,numpy as np,collections
from multiprocessing import Pool
import sua as Z
from quet import doc
T=Z.T0;M=json.load(open('moi.json'))
def lam(h):
    o,n=Z.K2.I[h];a=np.array(Z.K2.A[o:o+n],np.float64)/32768;b=doc(f'moi/{h}.mp3').astype(np.float64);_,r=Z.sua(b,*Z.loai(T[h][0][1]));want,_=Z.sua(a,*Z.loai(T[h][0][1]))
    m=min(len(b),n);best=max((float(np.dot(want[max(0,d):m+min(0,d)],b[max(0,-d):m-max(0,d)])/np.sqrt((want**2).sum()*(b**2).sum()+1e-12)),d) for d in range(-3,4))
    return h,dict(ret=r['ret'],rot=r['rot'],xung=r['xung'],ghi=r['ghi'],bo=r.get('bo',[]),dl=(len(b)-n)/24000,giong=round(best[0],4),d=best[1],cuoi=round(Z.lv(b[-120:]),1),muc=round(Z.lv(b)-Z.lv(want),2))
if __name__=='__main__':
    with Pool(2) as P:K=dict(P.imap_unordered(lam,list(M),chunksize=8))
    json.dump(K,open('kiem.json','w'));f=lambda t:sum(x[t] for x in K.values())
    print('còn rẹt',f('ret'),'tạch cuối',f('rot'),sum(x['rot']>0 for x in K.values()),'tạch lẻ',f('xung'));print('lệch dài',max(abs(x['dl']) for x in K.values()),'giống thấp nhất',sorted((x['giong'],T[h][0][1]) for h,x in K.items())[:8],'mức',min(x['muc'] for x in K.values()),max(x['muc'] for x in K.values()))
    print([ (T[h][0][1],q) for h,x in K.items() for q in x['ghi']][:20]);print([(T[h][0][1],x['rot'],x['cuoi']) for h,x in K.items() if x['rot']][:30])
    from anh import ve
