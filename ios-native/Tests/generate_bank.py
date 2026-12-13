from pathlib import Path
import collections,json,random
root=Path(__file__).resolve().parents[1]
qs=[]
for i,line in enumerate((root/'Tests/questions.tsv').read_text().splitlines()):
    section,topic,prompt,correct,*rest=line.split('|')
    assert len(rest)==5
    options=[correct]+rest[:4]
    assert len(set(options))==5
    random.Random(73129+i).shuffle(options)
    qs.append(dict(id=i+1,section=section,topic=topic,prompt=prompt,options=options,answer=options.index(correct),explanation=rest[4]))
assert len(qs)==120 and len({q['prompt'] for q in qs})==120
assert collections.Counter(q['section'] for q in qs)=={'Türkçe':40,'Matematik':40,'Sosyal Bilimler':20,'Fen Bilimleri':20}
(root/'Sources/Questions.json').write_text(json.dumps(qs,ensure_ascii=False,separators=(',',':')))
print('120 questions; valid sections, options and identities')
