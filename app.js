'use strict';
const $=id=>document.getElementById(id);
let manifest,authors,prayers,meditations,hymns,colors,records=new Map(),selected,available=[];
const fmt=new Intl.DateTimeFormat('ja-JP',{dateStyle:'full',timeZone:'UTC'});
const todayJST=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day};
function addDay(s,n){const t=new Date(s+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)}
function validDate(s){return /^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!Number.isNaN(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s}
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
function external(text,url,cls){const a=el('a',cls,text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
async function get(path){if(window.PD_EMBEDDED){if(!(path in window.PD_EMBEDDED))throw Error(path);return window.PD_EMBEDDED[path]}const res=await fetch('data/'+path+(path==='authors.json'?'?v=20261228-profiles64':['prayers.json','meditations.json'].includes(path)?'?v=20261228-author-dedup':''),{cache:'no-cache'});if(!res.ok)throw Error(path+' '+res.status);return res.json()}
function renderText(node,r){node.replaceChildren();if(!r){node.textContent='準備中';return}node.append(el('p','prose',r.body));const credit=el('div','credit');credit.append(el('p','book','『'+r.book.replace(/^『|』$/g,'')+'』'),el('p','author',r.author));node.append(credit)}
function renderReadings(groups){const target=$('readings');target.replaceChildren();for(const g of groups){if(g.label)target.append(el('h3',null,g.label));for(const options of g.passages){options.forEach((r,j)=>{if(j>0)target.append(el('div','alternative','または'));let a=external(r.label,r.url,'reading');a.append(el('span','external','読む ↗'));target.append(a)})}}}
function renderHymns(ids,video){const node=$('hymns');node.replaceChildren();for(const id of ids){const h=hymns[id];if(!h)continue;node.append(el('p','hymnnumber',h.book+' '+h.number+'番'),el('p','hymnlabel',h.title));if(h.url)node.append(external('ポケット奏楽で歌う ↗',h.url,'primary'));if(h.youtube_url)node.append(external('YouTubeで賛美を聴く ↗',h.youtube_url,'secondary'))}if(video){const section=el('div','youtube-section');section.append(el('p','hymnnumber','YouTube · '+video.channel),el('p','hymnlabel',video.title),external('YouTubeで賛美を聴く ↗',video.url,'secondary'));node.append(section)}}
function applyColor(season){const c=colors[season]||colors.ordinary;for(const [k,v] of Object.entries({page:c.bg,accent:c.fg,line:c.line}))document.documentElement.style.setProperty('--'+k,v);document.querySelector('meta[name=theme-color]').content=c.bg}
const SHARE_BASE='https://ecclesia-sys-jp.github.io/PocketDevotion/';
const SHARE_TITLE='ポケットデボーション｜まいにちの聖書・賛美・祈り';
let shareUrl=SHARE_BASE, shareText=SHARE_TITLE;
function updateShare(date,published){
 const u=new URL(SHARE_BASE);
 // Share only published dates; otherwise share the site itself.
 if(published&&validDate(date))u.searchParams.set('date',date);
 shareUrl=u.href;shareText=SHARE_TITLE+(published&&validDate(date)?'（'+fmt.format(new Date(date+'T00:00:00Z'))+'）':'');
 $('devotionLineShare').href='https://social-plugins.line.me/lineit/share?url='+encodeURIComponent(shareUrl);
 $('devotionXShare').href='https://twitter.com/intent/tweet?text='+encodeURIComponent(shareText)+'&url='+encodeURIComponent(shareUrl);
 $('devotionShareStatus').textContent='';
}
function initShare(){
 const native=$('devotionNativeShare'),copy=$('devotionCopyUrl'),status=$('devotionShareStatus');
 if(typeof navigator!=='undefined'&&typeof navigator.share==='function'){
  native.hidden=false;
  native.onclick=async()=>{try{await navigator.share({title:'ポケットデボーション',text:shareText,url:shareUrl})}catch(e){if(e.name!=='AbortError')status.textContent='共有できませんでした。リンクをコピーしてご紹介ください。'}};
 }
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(shareUrl);status.textContent='リンクをコピーしました。'}catch(e){status.textContent='次のURLを選択してコピーしてください：'+shareUrl}};
}
function show(date,push=false){if(!validDate(date))return;selected=date;const rec=records.get(date);$('dateHeading').textContent=fmt.format(new Date(date+'T00:00:00Z'));$('choose').value=date;$('prev').disabled=date<=available[0];$('next').disabled=date>=available.at(-1);$('season').textContent=rec?rec.day.liturgical_day:'未公開日';applyColor(rec?.day.season||'ordinary');$('status').textContent=manifest.preview?'試行版・日付別の組み合わせは公開前確認用':'';$('content').hidden=!rec;$('unavailable').hidden=!!rec;$('meditationPanel').open=false;
if(rec){renderReadings(rec.readings);renderHymns(rec.day.hymn_ids,rec.day.youtube);renderText($('prayer'),prayers[rec.day.prayer_id]);renderText($('meditation'),meditations[rec.day.meditation_id])}
updateShare(date,!!rec);
if(push){try{const u=new URL(location.href);if(u.protocol==='file:')u.hash='date='+date;else u.searchParams.set('date',date);history.pushState({},'',u)}catch(e){console.warn('日付URLの更新は未対応',e)}}
}
function renderAuthors(b){
 const list=el('div','authorList');
 Object.keys(authors).sort((a,b)=>a.localeCompare(b,'ja')).forEach(key=>{
  const author=authors[key],p=author.profile||authors[author.profileRef]?.profile;
  if(!p){list.append(el('div','infoAuthor',author.name));return}
  const item=el('details','infoAuthor authorProfile');item.setAttribute('name','author-profile');
  const summary=el('summary',null,author.name);
  const body=el('div','authorProfileBody');
  body.append(el('p','authorProfileMeta',[p.dates,p.region,p.role].join(' ｜ ')),el('p','authorProfileBio',p.bio),external('参考：'+p.sourceLabel,p.sourceUrl,'authorProfileSource'));
  item.append(summary,body);
  item.addEventListener('toggle',()=>{if(item.open)list.querySelectorAll('details[open]').forEach(other=>{if(other!==item)other.open=false})});
  list.append(item)
 });
 b.append(list)
}
function showInfo(type){const b=$('infoBody');b.replaceChildren();$('aboutExtras').hidden=type!=='about';if(type==='about'){b.append(el('h2',null,'ポケットデボーションについて'),el('p',null,'教会暦に根ざし、毎日の聖書、賛美、祈りと黙想を通して、日々の信仰生活を支える無料のウェブサイトです。'),el('p',null,'キリスト教の諸教派に受け継がれてきた女性たちの霊性を紹介します。聖書本文や賛美歌の歌詞は転載せず、外部サイトへのリンクを用意しています。広告・登録・課金はありません。'),el('p',null,'聖書日課はRCL Daily Readings（2005年版）の聖書箇所のみを掲載。教会暦の表示と色分けは本サイト独自のものです。'))}else{b.append(el('h2',null,'著者一覧'),el('p','infoCount','この期間に掲載する女性著者 '+Object.keys(authors).length+'名'));renderAuthors(b)}$('info').showModal()}
function requestedDate(){const u=new URL(location.href);return new URLSearchParams(u.hash.slice(1)).get('date')||u.searchParams.get('date')}
async function init(){try{[manifest,authors,prayers,meditations,hymns,colors]=await Promise.all(['manifest.json','authors.json','prayers.json','meditations.json','hymns.json','liturgical_colors.json'].map(get));for(const y of manifest.years){const [schedule,daily]=await Promise.all([get(y.schedule),get(y.readings)]);for(const [date,day] of Object.entries(schedule)){if(!daily[date])continue;if(records.has(date))throw Error('日付重複 '+date);records.set(date,{day,readings:daily[date]})}}available=[...records.keys()].sort();if(!available.length)throw Error('公開データがありません');$('choose').min=available[0];$('choose').max=available.at(-1);$('coverage').textContent='公開対象期間：'+available[0].replaceAll('-','/')+' ～ '+available.at(-1).replaceAll('-','/');let requested=requestedDate();show(validDate(requested)?requested:todayJST());$('prev').onclick=()=>show(addDay(selected,-1),true);$('next').onclick=()=>show(addDay(selected,1),true);$('today').onclick=()=>show(todayJST(),true);$('choose').onchange=()=>{if(validDate($('choose').value))show($('choose').value,true)};$('availableDate').onclick=()=>show(available.at(-1),true);$('aboutBtn').onclick=()=>showInfo('about');$('authorsBtn').onclick=()=>showInfo('authors');$('closeInfo').onclick=()=>$('info').close();window.addEventListener('popstate',()=>{const s=requestedDate();show(validDate(s)?s:todayJST())});}catch(e){$('status').textContent='データを読み込めませんでした。再読み込みしてください。';console.error(e)}}
initShare();
init();
