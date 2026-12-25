import json,numpy as np
from multiprocessing import Pool
from quet import doc
g=lambda k,p:(f'kho/{k}/{p}' if k!='preb' else '/home/claude/ces-training/preb/'+p)
def f(t):return t[0],np.clip(doc(t[1])*32767,-32768,32767).astype(np.int16)
if __name__=='__main__':
    T=json.load(open('tep.json'));I={};o=0
    with open('am.raw','wb') as w,Pool(4) as P:
        for h,a in P.imap_unordered(f,[(h,g(*v[0])) for h,v in T.items()],chunksize=30):w.write(a.tobytes());I[h]=(o,len(a));o+=len(a)
    json.dump(I,open('am.json','w'));print('xong',o/24000/3600,'giờ')
