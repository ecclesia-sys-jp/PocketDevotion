"""Generate standalone local HTML (double-click preview), with data embedded."""
import pathlib,json,sys,re
root=pathlib.Path(__file__).resolve().parents[1]
target=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else root.parent/'PocketDevotion_preview.html'
data={str(p.relative_to(root/'data')).replace('\\','/'):json.loads(p.read_text(encoding='utf-8')) for p in (root/'data').rglob('*.json')}
html=(root/'index.html').read_text(encoding='utf-8').replace('<link rel="icon" href="favicon.svg" type="image/svg+xml">','');html=re.sub(r'<link rel="stylesheet" href="style\.css(?:\?[^"\s]+)?">',lambda _: '<style>'+ (root/'style.css').read_text(encoding='utf-8')+'</style>',html)
payload=json.dumps(data,ensure_ascii=False).replace('<','\\u003c')
html=re.sub(r'<script src="app\.js(?:\?[^"\s]+)?" defer></script>',lambda _: '<script>window.PD_EMBEDDED='+payload+';</script><script>'+ (root/'app.js').read_text(encoding='utf-8')+'</script>',html)
target.write_text(html,encoding='utf-8')
print(target)
