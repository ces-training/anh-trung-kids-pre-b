import json,os,subprocess,sys,collections,numpy as np
from multiprocessing import Pool
import sua as Z
T=Z.T0;R=json.load(open('ke.json'));G=lambda k,p:(f'kho/{k}/{p}' if k!='preb' else '/home/claude/ces-training/preb/'+p)
os.makedirs('moi',exist_ok=True)
def tt(p):
    j=json.loads(subprocess.run(['ffprobe','-v','error','-select_streams','a:0','-show_entries','stream=codec_name,sample_rate,channels,bit_rate','-of','json',p],capture_output=True).stdout)['streams'][0];return j['codec_name'],int(j['sample_rate']),j['channels'],int(j.get('bit_rate',0))
def lam(h):
    p=G(*T[h][0]);c,sr,ch,br=tt(p);raw=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-'],capture_output=True).stdout;x=np.frombuffer(raw,np.float32).reshape(-1,ch).astype(np.float64)
    o,n=Z.K2.I[h];a=np.array(Z.K2.A[o:o+n],np.float64)/32768;b,r=Z.sua(a,*Z.loai(T[h][0][1]))
    if sr==24000 and ch==1:y=b[:,None]
    else:
        g=np.where(abs(a)>1e-4,b/np.where(abs(a)>1e-4,a,1),np.nan);i=np.arange(n);ok=~np.isnan(g)
        g[(b==0)&(a!=0)]=0;ok|=(b==0)&(a!=0);g=np.interp(np.arange(len(x))*24000/sr,i[ok],g[ok]);y=x*g[:,None]
    y=np.clip(y,-1,1);kb=min(320,max(32,round(br/1000)));kb=min([32,40,48,56,64,80,96,112,128,160,192,224,256,320],key=lambda t:abs(t-kb));q=f'moi/{h}.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac',str(ch),'-i','-','-c:a','libmp3lame','-b:a',f'{kb}k','-compression_level','0','-map_metadata','-1',q],input=y.astype('<f4').tobytes(),check=True)
    return h,(sr,ch,kb,os.path.getsize(p),os.path.getsize(q))
if __name__=='__main__':
    H=[h for h,x in R.items() if x['ret'] or x['rot'] or x['xung']];H=[h for h in H if T[h][0][1].lower().endswith('.mp3')];print('sửa',len(H),'khác đuôi',[T[h][0][1] for h,x in R.items() if (x['ret'] or x['rot'] or x['xung']) and h not in H][:5])
    with Pool(2) as P:K=dict(P.imap_unordered(lam,H,chunksize=8))
    json.dump(K,open('moi.json','w'));print(collections.Counter(v[:3] for v in K.values()));print('MB cũ/mới',sum(v[3] for v in K.values())/1e6,sum(v[4] for v in K.values())/1e6)
