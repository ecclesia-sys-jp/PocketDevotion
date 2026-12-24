# PocketDevotion
ポケットデボーション ― まいにちの聖書・賛美・祈り

公開用 v1.1.0｜2026-11-29〜2027-01-06（39日分）

[ポケットデボーション](https://ecclesia-sys-jp.github.io/PocketDevotion/)

## GitHub Pages
main ブランチのルートを公開元とする。ローカルではこのフォルダー内で python -m http.server 8000 を実行し、ブラウザーで http://localhost:8000 を開く。

## 内容を修正する
- data/prayers.json / meditations.json：本文、書名、著者名。IDは変更しない。採用済みJSONから39編ずつをそのまま転記した。
- data/authors.json：該当期間に登場する著者。著者名の表記揺れを確認する。
- data/hymns.json：讃美歌21の曲別リンク。youtube_url を設定すると追加ボタンが表示される。日別のYouTube選曲は schedule/2026-2027.json の youtube に登録（曲名・チャンネル名・リンク・テーマ）。39日分を教会暦と一般的な信仰主題に基づき選曲。動画一覧でリンクを確認したが試聴は未実施。外部リンクのみ。再生可否と内容は今後確認し、必要に応じて差し替える。
- data/readings/2026-2027.json：RCL 2005年版の聖書箇所のみ。新共同訳（Bible.com版1819）の章への直接リンク。節番号は英語版の引用箇所に従うため、日本語訳の節と相違する場合がある。複数章・選択箇所は表示上省略せず、先頭の章を開く。
- data/schedule/2026-2027.json：日付・教会暦上の日・典礼色キー・祈り・黙想・賛美のID。
- data/liturgical_colors.json：独自のエキュメニカルな配色規則。待降節、降誕節、公現日、通常の期間、四旬節、受難日、復活節、聖霊降臨日、三位一体主日、王であるキリストの主日を用意。
- data/manifest.json：公開期間を管理。次の年度を追加するときは年度別のreadings/schedule JSONを作成し years に登録する。既存年度を延長するには両方のJSONに日付を追加し end を更新する。
- 更新後に python tools/validate.py を実行。試用HTMLは python tools/build_preview.py 出力先.html で再生成。
- 収集・校閲用の元データ、許諾交渉中の文書は公開用フォルダに入れない。

## RCL・編集
出典: Revised Common Lectionary Daily Readings—Year B, 2005, pp. 1–5 (https://www.commontexts.org/wp-content/uploads/2015/11/DailyreadingsB.pdf).
Augsburg Fortressの2026-12-21の許諾に基づき、非営利・無料・広告なし、聖書箇所のみを使用。2024拡張版は対象外とした。12/22〜23は固定日課を優先。12/24・25、1/1は複数日課を表示。12/27、1/3は主日の日課を優先。2024版とAI編集利用の追加回答は未確認のため、祈り・黙想と賛美は教会暦の季節・祝日を基準に独立して選定した（RCL各箇所に対するAIによる内容選定は行わない）。
聖書本文は収録していない。権利者による指定クレジットを画面下部に表示する。
マザー・テレサなど審査中の著作は追加していない。祈りと黙想の本文は校閲済みデータを維持した。X投稿は実装しない。

## v1.1 更新
- 指定5チャンネルから39日分（動画重複なし）を追加。聖書・祈り・黙想・ポケット奏楽の割り当ては変更なし。

## 権利について
本リポジトリの掲載内容には第三者の権利や個別の利用許諾が関係するため、リポジトリ全体に一律の再利用ライセンスは設定していない。

## YouTube選曲の候補と編集方針
- [editorial/youtube_sources.json](editorial/youtube_sources.json)：指定チャンネル・単発動画候補と選曲方針。今後は原則として日本語で歌唱している動画を優先し、動画単位で確認する。外部リンクのみ。既公開の日付割り当ては変更しない。
