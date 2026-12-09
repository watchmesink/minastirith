"""Build a portable comparison gallery from fixed-view captures and their metadata."""
import html,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont

root=Path(__file__).resolve().parents[1]
folder=root/'docs/comparisons'
esc=html.escape

# The same crop and camera make the palace's rear contact easy to inspect.
before=folder/'iterations/3019.9/final-palace.png'
after=folder/'final-palace.png'
if before.exists() and after.exists():
    crop=(500,200,1270,840);w,h=crop[2]-crop[0],crop[3]-crop[1];gap=24
    comparison=Image.new('RGB',(w*2+gap*3,h+178),(20,32,30));draw=ImageDraw.Draw(comparison)
    try:
        label=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',22)
        title=ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia.ttf',32)
    except OSError:label=title=ImageFont.load_default()
    draw.text((gap,22),'THE PALACE AND MINDOLLUIN',font=title,fill=(234,231,220))
    for i,(path,caption) in enumerate([(before,'3019.9 · Flat shelf behind the hall'),(after,'3019.10 · Rock face against the rear wall')]):
        x=gap+i*(w+gap)
        draw.text((x,79),caption,font=label,fill=(206,192,151))
        comparison.paste(Image.open(path).convert('RGB').crop(crop),(x,115))
    draw.text((gap,h+134),'Identical camera, daylight and crop. Exact cliff profile and palace contact are reconstruction.',font=label,fill=(169,181,175))
    comparison.save(folder/'palace-mountain-comparison.jpg',quality=94)

groups=[('structure','Structure / silhouette'),('landmarks','Landmark exteriors'),('final','Final materials / exploration'),('final-evening','Evening light')]
sections=[]
for key,title in groups:
    metadata=folder/f'{key}-captures.json'
    if not metadata.exists():continue
    rows=json.loads(metadata.read_text())['records']
    cards=[]
    for row in rows:
        name=row['view'];file=f'{key}-{name}.png'
        if not (folder/file).exists():continue
        line=f"{row['revision']} · {row['light']} · {row['quality']} · {row['viewport'][0]} × {row['viewport'][1]} · {row['fov']}°"
        data=esc(json.dumps({k:row[k] for k in ['position','target','reference','collisionReady']},indent=2))
        cards.append(f'<figure><a href="{file}" target="_blank"><img loading="lazy" src="{file}" alt="{esc(name)} — {esc(title)}"/></a><figcaption><strong>{esc(name.replace("-"," ").title())}</strong><span>{esc(line)}</span><details><summary>Camera and reference</summary><pre>{data}</pre></details></figcaption></figure>')
    sections.append(f'<section id="{key}"><h2>{title}</h2><div class="grid">'+''.join(cards)+'</div></section>')

page='''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Minas Tirith · Reference comparisons</title>
<style>
:root{color-scheme:dark;--ink:#eae7dc;--muted:#a9b5af;--gold:#cec097}*{box-sizing:border-box}body{margin:0;background:#14201e;color:var(--ink);font:15px/1.65 system-ui,sans-serif}header,main,footer{max-width:1500px;margin:auto;padding:48px 5vw}header{border-bottom:1px solid #42514c}header p{max-width:790px;color:var(--muted)}.eyebrow{color:var(--gold);font-size:11px;letter-spacing:.25em;text-transform:uppercase}h1{font:clamp(38px,5vw,72px)/1.08 Georgia,serif;margin:20px 0}h2{font:32px Georgia,serif;margin:42px 0 20px}a{color:var(--gold)}nav{display:flex;flex-wrap:wrap;gap:12px 24px}nav a{text-decoration:none}a:focus-visible,summary:focus-visible{outline:2px solid #eeddb5;outline-offset:4px}.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}figure{margin:0;border:1px solid #3b4b46;background:#1b2a26;border-radius:6px;overflow:hidden}img{width:100%;height:auto;display:block}figcaption{padding:16px 20px}figcaption strong{display:block;font-weight:500;font-size:18px}figcaption span{display:block;color:var(--muted);font-size:12px}summary{cursor:pointer;color:var(--gold);font-size:12px;margin-top:12px}pre{white-space:pre-wrap;font-size:12px;color:#bbcbc1}p.note{color:var(--muted);max-width:870px}.reference img{height:360px;object-fit:contain;background:#090d0b}.full{grid-column:1/-1}footer{font-size:12px;color:var(--muted)}@media(max-width:850px){.grid{grid-template-columns:1fr}.reference img{height:auto}header,main,footer{padding:32px 20px}}
</style></head><body><header><div class="eyebrow">A study in seven levels · T.A. 3019</div><h1>Minas Tirith<br>Reference comparisons</h1><p>Fixed cameras for checking the city’s silhouette, landmark positions, exterior detail and surrounding geography. Click any capture for its full resolution. These are diagnostic stages of the current model.</p><nav><a href="#references">Sources</a><a href="#palace-update">Palace &amp; mountain</a><a href="#landscape-update">Mountain &amp; trees</a><a href="#structure">Structure</a><a href="#landmarks">Landmarks</a><a href="#final">Materials</a><a href="#final-evening">Evening</a><a href="../VALIDATION.md">Validation report</a></nav></header><main>
<section id="references"><h2>Architectural references</h2><p class="note">The film frame and Wētā collectible constrain visual vocabulary and silhouette. These are not registered camera matches or dimensioned production surveys. Source images remain private study material outside the application build.</p><div class="grid reference"><figure><img src="../references/film-arrival.jpg" alt="Film arrival frame used as an architectural reference"><figcaption><strong>Film arrival</strong><span>The Return of the King (2003), reproduced on Wikipedia; see reference notes.</span></figcaption></figure><figure><img src="../references/weta-oblique.jpg" alt="Oblique Wētā collectible photograph"><figcaption><strong>Wētā supporting elevation</strong><span>A derivative of the film miniature; exact scale and camera pose are unknown.</span></figcaption></figure></div><p class="note">Source authority, published dimensions and interpretation choices: <a href="../REFERENCE-SPECIFICATION.md">reference specification</a>. Remaining differences: more regular terrace spacing, repeated house kits, simplified carved ornament and interpreted terrain.</p></section>
<section id="palace-update"><h2>The palace against the mountain</h2><p class="note">Revision 3019.10 replaces the 412.5 m flat shelf behind the hall with a closed, rising rock face against its rear wall. The front crest rises above the roof and continues west into Mindolluin. Rath Dínen and its exterior approach remain exposed on the northern flank. This direct contact is a reconstruction decision.</p><figure><a href="palace-mountain-comparison.jpg" target="_blank"><img src="palace-mountain-comparison.jpg" alt="Matching close views showing the flat shelf replaced by a rising rock face against the palace rear"></a><figcaption><strong>3019.9 → 3019.10</strong><span>Identical camera, daylight and crop. Full captures: <a href="iterations/3019.9/final-palace.png">before</a> · <a href="final-palace.png">after</a>.</span></figcaption></figure></section>
<section id="landscape-update"><h2>Earlier mountain connection and planting</h2><p class="note">The same arrival camera before and after revision 3019.9: a rising shoulder joined the far rear of the spur to Mindolluin, with 2,084 landscape trees in nearby groves, orchards and field boundaries. This earlier change left the palace shelf, corrected above, in place. The exact terrain and planting are reconstruction decisions.</p><figure><a href="mountain-and-trees-comparison.jpg" target="_blank"><img src="mountain-and-trees-comparison.jpg" alt="Matching arrival views before and after the earlier mountain connection and tree planting update"></a><figcaption><strong>3019.8 → 3019.9</strong><span>Identical camera, field of view and daylight preset. Click to inspect at full resolution.</span></figcaption></figure></section>
'''+''.join(sections)+'''</main><footer>Original model and surface assets. Copyright in the reference photographs remains with their respective holders. The application build contains original local assets only.</footer></body></html>'''
(folder/'index.html').write_text(page)

names=['arrival','front','overhead','gate','citadel','palace','tree','alley','healing','hallows','pelennor','anduin']
items=[(name,folder/f'final-{name}.png') for name in names if (folder/f'final-{name}.png').exists()]
w,h=560,350;gap=18;caption=38;cols=3;rows=(len(items)+cols-1)//cols
sheet=Image.new('RGB',(cols*w+(cols+1)*gap,70+rows*(h+caption+gap)),(20,32,30))
draw=ImageDraw.Draw(sheet)
try:font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',17);heading=ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia.ttf',26)
except OSError:font=heading=ImageFont.load_default()
draw.text((gap,20),'MINAS TIRITH · FINAL REFERENCE VIEWS',font=heading,fill=(234,231,220))
for i,(name,path) in enumerate(items):
    x=gap+(i%cols)*(w+gap);y=70+(i//cols)*(h+caption+gap)
    im=Image.open(path).convert('RGB');im.thumbnail((w,h),Image.Resampling.LANCZOS)
    sheet.paste(im,(x,y));draw.text((x,y+h+8),name.replace('-',' ').title(),font=font,fill=(206,192,151))
sheet.save(folder/'contact-sheet.jpg',quality=90)
print(f'Wrote comparison gallery and {len(items)}-view contact sheet.')
