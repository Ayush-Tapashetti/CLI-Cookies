import json
from PIL import Image, ImageDraw, ImageFont
# K outline, O orange, D stripe, W cream, P pink, E eye, B tear
base=[
"..KK........KK..",
".KPOK......KOPK.",
".KPOOKKKKKKOOPK.",
".KOOODODDODOOOK.",
"KOOOOOOOOOOOOOOK",
"KOOOOOOOOOOOOOOK",
"KOOOOOOOOOOOOOOK",
"KOOOOOOOOOOOOOOK",
"KOWWWWWPPWWWWWOK",
".KWWWWKWWKWWWWK.",
"..KKWWWKKWWWKK..",
"..KOOKKKKKKOOK..",
".KOOOWWWWWWOOOK.",
".KOOOWWWWWWOOOKK",
".KOWWKWWWWKWWOKK",
"..KKKKKKKKKKKK.."]
faces={"happy":{5:(3,"..K.."),},}
def face(rows):
    g=[list(r) for r in base]
    for y,l,r in rows:
        for i,c in enumerate(l): g[y][2+i]=c
        for i,c in enumerate(r): g[y][10+i]=c
    return ["".join(x) for x in g]
moods={
"happy":face([(5,"OKKO","OKKO"),(6,"KOOK","KOOK")]),
"okay":face([(5,"OEEO","OEEO"),(6,"OEEO","OEEO")]),
"sad":face([(5,"OOKK","KKOO"),(6,"OEEO","OEEO"),(7,"OBOO","OOOO")]),
"fainted":face([(5,"KOKO","OKOK"),(6,"OKOO","OOKO"),(7,"KOKO","OKOK")])}
pal={"K":"#2b1d16","O":"#f29a45","D":"#c8661f","W":"#fff1dc","P":"#f48a9b","E":"#1f3b2c","B":"#5bb8ff"}
for r in moods.values(): assert len(r)==16 and all(len(x)==16 for x in r)
open('src/ui/sprites.json','w').write(json.dumps({"palette":pal,"moods":moods},indent=1))
s=14;W=16*s+40
im=Image.new("RGB",(W*4,16*s+70),"#16161e");d=ImageDraw.Draw(im);f=ImageFont.load_default(size=18)
for n,(m,r) in enumerate(moods.items()):
    for y,row in enumerate(r):
        for x,c in enumerate(row):
            if c!=".": d.rectangle([n*W+20+x*s,20+y*s,n*W+19+(x+1)*s,19+(y+1)*s],fill=pal[c])
    d.text((n*W+W//2,16*s+45),m,font=f,fill="#ddd",anchor="mm")
im.save('reports/cat-preview.png')
