#!/usr/bin/env python3
"""Vẽ lại Big book U8 trang 1–4 (Leo phải tóc xoăn). Một tờ lưới 2×2 cỡ 4K, gửi theo lô (batch, rẻ một nửa). Khoá chỉ qua GEMINI_API_KEY.
python3 ve_u8.py <mau1.jpg> <mau2.jpg> <thư mục ra>          → chạy khô
GEMINI_API_KEY=… python3 ve_u8.py … --ve                      → gửi lô rồi chờ"""
import sys, os, json, base64, time, urllib.request, urllib.error
MO = 'gemini-3.1-flash-image'
LENH = """Draw ONE square image containing a 2x2 grid of 4 separate picture-book illustrations, separated by plain white gutters. No text, no letters, no numbers, no labels, no speech bubbles anywhere.

They are the missing first four pages of the magic-show book in reference image 1. Match reference image 1 exactly: same flat colours, same thick dark-brown outlines, same cream wall, same warm wooden floor, same round-cornered table with a plain blue tablecloth, same black top hat with a RED band, same camera distance. In every illustration the boy stands on the left of the table, the girl stands on the right, the hat is on the table between them. Exactly two children in every illustration and nobody else.

The boy (copy him from reference images 1 and 2, identical in all four): big fluffy CURLY light-brown hair, round curls all over; olive-green button-up shirt with two chest pockets; purple cape tied at the neck; dark grey trousers; olive sneakers; light skin. His hair is never straight, never dark, never short. He holds one thin black magic wand with white tips.
The girl (copy her from reference images 1 and 2, identical in all four): long wavy brown hair, a red flower with a yellow centre in her hair, warm brown skin, red coat with a white lace collar and black buttons, navy trousers, brown shoes. She has no ponytail.
Each child has two arms, two legs, five fingers on each hand.

Top-left illustration: two long white rabbit ears with pink insides stick straight up out of the hat; the rest of the rabbit is hidden inside. The boy smiles proudly and points his wand at the hat. The girl leans forward, curious, mouth open in a small round shape.
Top-right illustration: a duck peeks out of the hat, so that only the top of its round yellow head and its wide orange bill resting over the brim can be seen. The boy grins and holds his wand up in one hand. The girl points at the hat with one finger, puzzled, one eyebrow raised.
Bottom-left illustration: two open grey-and-white bird wings spread out of the top of the hat, one to each side, with three small loose feathers in the air; the rest of the bird is hidden inside. The boy grins and holds his wand up. The girl looks amazed, both hands on her cheeks.
Bottom-right illustration: the hat has been moved to the left part of the table and a small round glass fish bowl half full of light-blue water stands to its right, still on the table; one orange fish fin sticks up out of the water and the fish itself is hidden below ripples. The boy grins and points his wand at the bowl. The girl bends down to look at the bowl, puzzled, hands on her knees."""
def goi(duong, than=None):
    r = urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/' + duong, json.dumps(than).encode() if than is not None else None, {'Content-Type': 'application/json', 'x-goog-api-key': os.environ['GEMINI_API_KEY']})
    try: return json.load(urllib.request.urlopen(r, timeout=300))
    except urllib.error.HTTPError as e: sys.exit(f'LỖI {e.code}: {e.read().decode()[:500]} (dừng, không thử lại)')
def anh(p): return {'inlineData': {'mimeType': 'image/jpeg', 'data': base64.b64encode(open(p, 'rb').read()).decode()}}
if __name__ == '__main__':
    m1, m2, ra = sys.argv[1:4]
    yc = {'contents': [{'role': 'user', 'parts': [{'text': 'Reference image 1 (four finished pages of the same book):'}, anh(m1), {'text': 'Reference image 2 (close-up of the boy and the girl):'}, anh(m2), {'text': LENH}]}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '1:1', 'imageSize': '4K'}}}
    print('1 tờ 4K, theo lô 0,076 USD (gọi thường 0,151 USD); yêu cầu', len(json.dumps(yc)) // 1024, 'KB')
    if '--ve' not in sys.argv: sys.exit()
    so = ra + '/lo-u8.txt'                                                     # có mã lô rồi thì chỉ chờ, không gửi lại
    if os.path.exists(so): ten = open(so).read().strip()
    else: ten = goi(f'models/{MO}:batchGenerateContent', {'batch': {'displayName': 'preb-u8-p1-4', 'inputConfig': {'requests': {'requests': [{'request': yc, 'metadata': {'key': 'u8'}}]}}}})['name']; open(so, 'w').write(ten)
    print('lô', ten, flush=True)
    for _ in range(110):
        j = goi(ten); tt = j.get('metadata', {}).get('state', ''); 
        if j.get('done') or tt.endswith(('SUCCEEDED', 'FAILED', 'CANCELLED', 'EXPIRED')): break
        time.sleep(5)
    else: sys.exit('lô chưa xong, chạy lại lệnh này để chờ tiếp (không tốn thêm)')
    json.dump(j, open(ra + '/lo-u8.json', 'w')); n = 0
    def tim(o):
        global n
        if isinstance(o, dict):
            d = o.get('inlineData')
            if d and d.get('data'): n += 1; open(f'{ra}/u8-to{n}.png', 'wb').write(base64.b64decode(d['data']))
            for v in o.values(): tim(v)
        elif isinstance(o, list): [tim(v) for v in o]
    tim(j); print('trạng thái', tt, 'số ảnh', n)
