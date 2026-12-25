import sys,json,numpy as np
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
I=json.load(open('am.json'));A=np.memmap('am.raw',np.int16,'r');T=json.load(open('tep.json'))
def ve(ds,ra,cot=6):
    # ds: (h, t0, t1, nhãn)
    n=len(ds);r=-(-n//cot);f,ax=plt.subplots(r*2,cot,figsize=(cot*3.2,r*2.6),gridspec_kw=dict(height_ratios=[1,2]*r,hspace=.15,wspace=.05))
    for a in ax.flat:a.axis('off')
    for i,(h,t0,t1,lb) in enumerate(ds):
        o,m=I[h];s,e=max(0,int(t0*24000)),min(m,int(t1*24000));x=np.array(A[o+s:o+e])/32768.;x=np.r_[x,np.zeros(1200)]
        a=ax[i//cot*2][i%cot];a.plot(x,lw=.4,color='k');a.set_ylim(-.6,.6);a.set_xlim(0,len(x));a.set_title(lb[-46:],fontsize=6,pad=1)
        b=ax[i//cot*2+1][i%cot];b.specgram(x+1e-6*np.random.randn(len(x)),NFFT=192,noverlap=144,Fs=24000,cmap='magma',vmin=-120,vmax=-45)
    f.savefig(ra,dpi=90,bbox_inches='tight');plt.close(f)
if __name__=='__main__':
    K=json.load(open('duoi.json'))
    H=next(h for h in T if T[h][0][1].endswith('sd-s36-en.mp3'));ve([(H,k,k+4,f'{k}s') for k in range(8,56,4)],'a_nghe.png',4)
    z=[(x['roi'],h) for h,x in K.items() if x.get('roi',0)>25 and x['lc']>-15 and 'thu-cung' not in T[h][0][1]];z.sort(reverse=True);print(len(z))
    ve([(h,K[h]['dai']-.5,K[h]['dai'],T[h][0][0]+'/'+T[h][0][1]) for _,h in z[3:51]],'a_roi1.png',8)
    k=[(x['khoi']['f'],h) for h,x in K.items() if 'khoi' in x and x['khoi']['dai']<=.2 and x['khoi']['f']>.12 and x['khoi']['muc']>-22 and 'thu-cung' not in T[h][0][1]];k.sort(reverse=True)
    ve([(h,K[h]['dai']-.6,K[h]['dai'],T[h][0][0]+'/'+T[h][0][1]) for _,h in k[3:51]],'a_khoi1.png',8)
