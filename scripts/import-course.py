#!/usr/bin/env python3
"""Import an approved Duayen release ZIP, without executing its scripts."""
import argparse,json,pathlib,re,zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1]/'src/course/books'
def validate(meta,data):
    bid=meta['id']; assert re.fullmatch(r'F\d{2}',bid)
    chapters=data['chapters']; tests=data['tests']; formulas=data['formulas']; expected=meta['expected']
    lessons=[l for c in chapters for l in c['lessons']]
    practice=[q for l in lessons for q in l['qs']]
    testqs=[q for t in tests for q in t['qs']]
    for k, v in [('chapters',chapters),('lessons',lessons),('practice',practice),('tests',tests),('test_items',testqs)]: assert len(v)==expected[k],(bid,k,len(v),expected[k])
    assert [q['num'] for q in practice+testqs]==list(range(1,len(practice+testqs)+1))
    assert len({q['id'] for q in practice+testqs})==len(practice+testqs)
    assert len({c['id'] for c in chapters})==len(chapters)
    assert len({l['id'] for l in lessons})==len(lessons)
    assert all(l['chapter']==c['id'] for c in chapters for l in c['lessons'])
    assert all(q['micro']==l['id'] for l in lessons for q in l['qs'])
    assert len({f['id'] for f in formulas})==len(formulas) and formulas
    assert all(f['chapter'] in {c['id'] for c in chapters} for f in formulas)
    assert all(q['id'].startswith(bid+'-') and q['stem'] and q['solution'] and q['answer'] and q['hint'] for q in practice+testqs)
    assert all(len(q['options'])==5 and [o['letter'] for o in q['options']]==list('ABCDE') and next(o['value'] for o in q['options'] if o['letter']==q['letter'])==q['answer'] for q in testqs)
    assert all(c['summary']['opening'] and c['summary']['self'] and c['summary']['answer'] for c in chapters)
    step_ids=['formulas']+[c['id']+'-summary' for c in chapters]+[c['id']+'-KD' for c in chapters]+[l['id'] for l in lessons]+[l['support_id'] for l in lessons]+[q['id'] for q in practice+testqs]
    assert len(step_ids)==len(set(step_ids)), 'Tekrarlı adım kimliği'
    visuals=[c['summary']['visual'] for c in chapters]+[q.get('visual') for q in practice+testqs]
    for v in filter(None,visuals):
        if v.startswith('VIS:PLANE:'):
            parts=v.split(':');assert len(parts) in (6,7) and (len(parts)==6 or parts[6]=='hide'),v
            _,_,a,b,c,mode=parts[:6];assert int(a)>0 and int(b)>0 and int(c)>0 and mode in {'eq','le','lt','quad'},v
        if v.startswith(('VIS:VENN:','VIS:VENN3:')):
            parts=v.split(':');assert len(parts)==(10 if parts[1]=='VENN3' else 6) and all(re.fullmatch(r'\d+',n) for n in parts[2:]),v
        if v.startswith('VIS:GEO:'):
            shapes=json.loads((ROOT.parent/'geometry.json').read_text());assert v.split(':')[2] in shapes,v
        if v.startswith('VIS:FUNC:'):
            raw=v.split(':')[2]; pts=[tuple(map(int,p.split(','))) for p in raw.split(';')]
            assert 2<=len(pts)<=8 and all(re.fullmatch(r'-?\d+,-?\d+',p) for p in raw.split(';')),v
            assert all(a[0]<b[0] for a,b in zip(pts,pts[1:])) and all(abs(n)<=20 for p in pts for n in p),v
        if v.startswith('VIS:STAT:'):
            _,_,kind,unit,raw=v.split(':')
            pairs=[(key,int(value)) for key,value in (z.split('=') for z in raw.split(','))]
            assert kind in ('hist','bar','line','pie') and unit and len(pairs)>=2 and len(set(k for k,_ in pairs))==len(pairs) and all(n>0 for _,n in pairs),v
            if kind=='pie': assert sum(n for _,n in pairs)==360,v
            if kind=='hist':
                bins=[tuple(map(int,k.split('–'))) for k,_ in pairs]
                assert len({b-a for a,b in bins})==1 and all(b>a for a,b in bins) and all(b==c for (_,b),(c,_) in zip(bins,bins[1:])),v
        if v.startswith('VIS:'):assert v.split(':')[1] in {'INT','LINE','FLOW','RECT','TREE','CYCLE','X','COL','WHOLE','XX','GFR','NFR','N2FR','ABFR','MFR','PLANE','V','BOUND','RAY','PAIR','STAT','VENN','VENN3','FUNC','GEO'},v
        elif not v.startswith(('AX:','TREE:')):
            rows=v.removeprefix('T:').split('~')
            assert len(set(len(r.split('/')) for r in rows))==1, v
    return len(lessons),len(formulas),len(practice+testqs)
def loadzip(path):
    with zipfile.ZipFile(path) as z:
        names=[n for n in z.namelist() if n.endswith('kaynak/Icerik.json')]
        assert len(names)==1, names
        n=names[0]; base=n.rsplit('/',1)[0]
        return json.loads(z.read(base+'/book.json')),json.loads(z.read(n))
def write(path,d):
    path.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
def importzip(path):
    meta,data=loadzip(path); counts=validate(meta,data)
    # Validate every optional PDF before mutating any catalogue or public file.
    pdf_bytes={}
    if meta.get('pdfs'):
        expected={'Dijital PDF':('dijital','-Dijital.pdf'),'Baskı PDF':('baski','-Baski.pdf'),'Çözüm PDF':('cozumler','-Cozumler.pdf')}
        assert set(meta['pdfs'])==set(expected)
        with zipfile.ZipFile(path) as z:
            for label,(kind,suffix) in expected.items():
                rel=f'fasikuller/{meta["id"]}/{kind}.pdf'
                assert meta['pdfs'][label]==rel
                names=[n for n in z.namelist() if n.rsplit('/',1)[-1].startswith('Duayen-'+meta['id']+'-') and n.endswith(suffix)]
                assert len(names)==1,(meta['id'],label,names)
                content=z.read(names[0]);assert content.startswith(b'%PDF-') and b'%%EOF' in content[-1024:],names[0]
                pdf_bytes[rel]=content
    book=ROOT/meta['id'];book.mkdir(parents=True,exist_ok=True)
    records={'meta.json':{**meta,'formulas':data['formulas']}}
    records.update({f"chapter-{c['id']}.json":c for c in data['chapters']})
    records.update({f"test-{t['id']}.json":t for t in data['tests']})
    for name,d in records.items():write(book/name,d)
    for old in book.glob('*.json'):
        if old.name not in records:old.unlink()
    for rel,content in pdf_bytes.items():
        dest=ROOT.parents[2]/'public'/rel;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(content)
    print(meta['id'],*counts)
def verify():
    for book in sorted(ROOT.iterdir()):
        if not book.is_dir():continue
        meta=json.loads((book/'meta.json').read_text())
        data={'chapters':[json.loads(p.read_text()) for p in sorted(book.glob('chapter-*.json'))], 'tests':[json.loads(p.read_text()) for p in sorted(book.glob('test-*.json'))], 'formulas':meta['formulas']}
        print(meta['id'],*validate(meta,data))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('archives',nargs='*');p.add_argument('--verify',action='store_true');p.add_argument('--inbox',action='store_true');a=p.parse_args()
    for path in a.archives:importzip(path)
    if a.inbox:
        for path in sorted((ROOT.parents[2]/'course-inbox').glob('*.zip')):importzip(path)
    if a.verify:verify()
