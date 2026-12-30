# ドット文字の太字を作る。DotGothic16（OFL）の字を、ドットの幅の dx・dy 倍だけずらして重ねる
#   pip install fonttools brotli skia-pathops ／ npm の @fontsource/dotgothic16 の files を D に置く
#   python tools/dotfont.py n.woff2 0.6 0.6（本文）／ b.woff2 1 0.5（見出し・ボタン）→ base64 にして game/data/font.js へ
import sys,glob,collections
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.fontBuilder import FontBuilder
import pathops
out,dx,dy=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]); only=set(sys.argv[4]) if len(sys.argv)>4 else None
D='node_modules/@fontsource/dotgothic16/files/'
order=['.notdef'];gl={};adv={};cm={};meta=None
fs=sorted(glob.glob(D+'*japanese*.woff2')+glob.glob(D+'*latin-*400*.woff2')+glob.glob(D+'*cyrillic*.woff2'))
for f in fs:
    t=TTFont(f);gs=t.getGlyphSet();c=t.getBestCmap();U=t['head'].unitsPerEm
    if meta is None: meta=(U,t['hhea'].ascent,t['hhea'].descent,t['OS/2'].usWinAscent,t['OS/2'].usWinDescent);print(meta)
    for u,g in c.items():
        if u in cm or only and chr(u) not in only: continue
        n='u%04X'%u;cm[u]=n;order.append(n);adv[n]=t['hmtx'][g][0]
        r=DecomposingRecordingPen(gs);gs[g].draw(r)
        o=pathops.Path();S=[(0,0)] if not dx and not dy else [(sx*dx/2*U/16,sy*dy/2*U/16) for sx in((-1,1) if dx else (0,)) for sy in((-1,1) if dy else (0,))]
        ps=[]
        for x,y in S:
            p=pathops.Path();q=p.getPen(glyphSet=None)
            for op,a in r.value: getattr(q,op)(*[(b[0]+x,b[1]+y) if b is not None else None for b in a])
            ps.append(p)
        o=ps[0]
        for p in ps[1:]: o=pathops.op(o,p,pathops.PathOp.UNION)
        if len(ps)==1: o.simplify()
        o.convertConicsToQuads();T=TTGlyphPen(None);o.draw(T);gl[n]=T.glyph()
U,asc,des,wa,wd=meta;gl['.notdef']=TTGlyphPen(None).glyph();adv['.notdef']=U
fb=FontBuilder(U,isTTF=True);fb.setupGlyphOrder(order);fb.setupCharacterMap(cm);fb.setupGlyf(gl);g=fb.font['glyf'];fb.setupHorizontalMetrics({n:(adv[n],getattr(g[n],'xMin',0) or 0) for n in order});fb.setupHorizontalHeader(ascent=asc,descent=des)
fb.setupNameTable({'familyName':'Gekitotu Dot','styleName':'Bold','copyright':'Copyright 2020 The DotGothic16 Project Authors (https://github.com/fontworks-fonts/DotGothic16). Emboldened for this game.','licenseDescription':'This Font Software is licensed under the SIL Open Font License, Version 1.1.','licenseInfoURL':'http://scripts.sil.org/OFL'})
fb.setupOS2(sTypoAscender=asc,sTypoDescender=des,usWinAscent=wa,usWinDescent=wd,usWeightClass=700);fb.setupPost();fb.font.flavor='woff2' if out.endswith('.woff2') else None;fb.save(out);print(out,len(order))
