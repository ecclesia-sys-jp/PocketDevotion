"""Validate published data. No network, no external master file required."""
import json, pathlib, datetime,re,sys
root=pathlib.Path(__file__).resolve().parents[1]/'data'
def load(p):return json.loads((root/p).read_text(encoding='utf-8'))
def check(cond,msg):
 if not cond: raise ValueError(msg)
manifest=load('manifest.json');pr,md,au,hy,co=[load(f+'.json') for f in ('prayers','meditations','authors','hymns','liturgical_colors')]
for name,author in au.items():
 if 'profile' in author:
  p=author['profile']
  check('profileRef' not in author and all(isinstance(p.get(x),str) and p[x].strip() for x in ('dates','region','role','bio','sourceLabel','sourceUrl')),'著者プロフィール不正 '+name)
  check(p['sourceUrl'].startswith('https://'),'プロフィール出典URL不正 '+name)
 if 'profileRef' in author:
  ref=author['profileRef']
  check(ref!=name and ref in au and 'profile' in au[ref] and 'profile' not in author,'プロフィール参照不正 '+name)
aliases={'リジューのテレーズ':'リジュのテレーズ','ヘルフタのゲルトルート':'ヘルフタのゲルトルート（大聖ゲルトルート）','ヘルフタのゲルトルート（大ゲルトルート）':'ヘルフタのゲルトルート（大聖ゲルトルート）','フランシス・リドリー・ハヴァーガル':'フランシス・リドリー・ハヴァガル','ヒルデガルト・フォン・ビンゲン':'ビンゲンのヒルデガルト','スウェーデンのビルギッタ':'スウェーデンのビルギッタ（ブリジッタ）','ジョゼフィン・バトラー':'ジョセフィン・バトラー','エディット・シュタイン':'エディット・シュタイン（十字架の聖テレジア・ベネディクタ）','メアリー・ランディー・ダンカン':'メアリー・ランディ・ダンカン','リナ・サンデル':'リーナ・サンデル（カロリーナ・サンデル＝ベリ）','ユリー・フォン・ハウスマン':'ユリー・ハウスマン','サラ・ドゥードニー':'サラ・ダウドニー','エリザベス・ペイソン・プレンティス':'エリザベス・プレンティス','アンナ・ローティティア・ウェアリング':'アンナ・レティシア・ウェアリング','メアリー・アルテミシア・ラスベリー':'メアリー・A・ラスバリー','アナ・レティシア・バーボールド':'アンナ・レティシア・バーボールド','ジェーン・フォックス・クルードソン':'ジェーン・クルードソン','エリザ・F・モリス':'イライザ・F・モリス','エライザ・ファニー・モリス':'イライザ・F・モリス','ルイーゼ・フォン・マリヤック':'ルイーズ・ド・マリヤック'}
for retired in aliases:
 check(retired not in au,'統合済み著者名の再登録 '+retired)
def canonical(a):return aliases.get(a,a)
for table,category in [(pr,'prayer'),(md,'meditation')]:
 for key,row in table.items():
  check(row['id']==key and row['category']==category and all(row.get(x) for x in ('body','book','author')),'本文・書名・著者不足 '+key)
  check(row['author'] in au,'著者未登録 '+key)
seen=set();pused=set();mused=set();videos={}
approved_video_reuse = {
    'https://www.youtube.com/watch?v=eCPPPo7G8as': {'2027-02-25', '2027-03-25'},
}
for y in manifest['years']:
 sched=load(y['schedule']);rd=load(y['readings'])
 start=datetime.date.fromisoformat(y['start']);end=datetime.date.fromisoformat(y['end']); expected={(start+datetime.timedelta(days=n)).isoformat() for n in range((end-start).days+1)}
 check(set(sched)==set(rd)==expected,'日付範囲不一致 '+y['id'])
 for date,d in sched.items():
  check(date not in seen,'年度間日付重複 '+date);seen.add(date)
  check(d['date']==date and d['season'] in co and d['liturgical_day'],'教会暦不整合 '+date)
  p,m=d['prayer_id'],d['meditation_id'];check(p in pr and m in md,'祈り・黙想参照不正 '+date)
  check(canonical(pr[p]['author'])!=canonical(md[m]['author']),'同日著者重複 '+date)
  check(p not in pused and m not in mused,'文章の重複割り当て '+date);pused.add(p);mused.add(m)
  check(d['hymn_ids'] and all(h in hy for h in d['hymn_ids']),'賛美参照不正 '+date)
  if d.get('youtube'):
   v=d['youtube'];check(all(v.get(x) for x in ('title','channel','url','theme')) and re.fullmatch(r'https://www\.youtube\.com/watch\?v=[A-Za-z0-9_-]{11}',v['url']),'YouTubeデータ不正 '+date)
   first_date = videos.setdefault(v['url'], date)
   check(first_date == date or approved_video_reuse.get(v['url']) == {first_date, date},
         'YouTube動画重複 '+date)
  check(rd[date] and all(g['passages'] for g in rd[date]),'聖書箇所なし '+date)
  for g in rd[date]:
   for options in g['passages']:
    check(options and all(x.get('label') and x.get('reference') and re.fullmatch(r'https://www\.bible\.com/ja/bible/1819/[A-Z0-9]+\.\d+',x['url']) for x in options),'聖書リンク不正 '+date)
for h in hy.values():
 check(h['url'].startswith('https://ecclesia-sys-jp.github.io/Hymns/'),'ポケット奏楽リンク不正')
 if h.get('youtube_url'):check(re.match(r'https://(www\.youtube\.com/|youtu\.be/)',h['youtube_url']),'YouTube URL不正')
print(f'OK: {len(seen)}日・祈り{len(pused)}編・黙想{len(mused)}編・賛美{len(hy)}曲・著者{len(au)}名')

print(f'OK: YouTube {len(videos)}動画')
