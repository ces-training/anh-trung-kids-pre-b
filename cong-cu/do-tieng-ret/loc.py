import json,numpy as np,collections
from multiprocessing import Pool
from scipy.signal import butter,sosfilt
import sua as Z
from quet import doc
T=Z.T0;R=json.load(open('ke.json'));M=json.load(open('moi.json'));HP=butter(4,5000,'hp',fs=24000,output='sos')
def cl(a):
    """điểm tạch lớn nhất tại các chỗ rơi im: cao tần tại mép so với 8-20ms trước, và mức tuyệt đối"""
    a=np.r_[a,np.zeros(600)];h=sosfilt(HP,a);W=60;k=len(a)//W;l=10*np.log10((a[:k*W].reshape(k,W)**2).mean(1)+1e-10);H=10*np.log10((h[:k*W].reshape(k,W)**2).mean(1)+1e-10);b=(-99,0,-99)
    for i in range(10,k-3):
        if l[i:i+3].max()<-60 and l[i-1]>-60 and l[i-5:i].max()>-38:
            m=H[i-2:i+1].max();t=np.median(H[i-9:i-3]);
            if m>-55 and m-t>b[0]:b=(round(float(m-t),1),i*W/24000,round(float(m),1))
    e=float(abs(a[-624:-600]).max());return b,round(e,3)
def lam(h):
    o,n=Z.K2.I[h];a=np.array(Z.K2.A[o:o+n],np.float64)/32768;return h,(cl(a),cl(doc(f'moi/{h}.mp3').astype(np.float64)))
if __name__=='__main__':
    H=[h for h in M if R[h]['rot'] and not R[h]['ret']]
    with Pool(2) as P:K=dict(P.imap_unordered(lam,H,chunksize=8))
    giu=[h for h in M if R[h]['ret'] or R[h]['xung']];them=[h for h in H if h not in giu and (K[h][0][0][0]>8 or K[h][0][1]>.015)]
    print('rẹt+tạch lẻ',len(giu),'thêm tạch thật',len(them),'bỏ',len(M)-len(giu)-len(them));print(collections.Counter('/'.join((T[h][0][0]+'/'+T[h][0][1]).split('/')[:-1]) for h in them).most_common(20))
    print('trước/sau',[(K[h][0],K[h][1]) for h in them[:25]])
    json.dump(giu+them,open('giu.json','w'));c=collections.Counter(k for h in giu+them for k,_ in T[h]);print(len(giu+them),c)
    from anh import ve
    ve([(h,(K[h][0][0][1] if K[h][0][0][0]>8 else R[h] and Z.K2.I[h][1]/24000)-.3,(K[h][0][0][1] if K[h][0][0][0]>8 else Z.K2.I[h][1]/24000)+.05,T[h][0][1]+str(K[h][0])) for h in them[:48]],'a_them.png',8)
