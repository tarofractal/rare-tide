# コトラの大深坑 ｜ RARE TIDE

珍しい正解ほど深く潜れる、全8問の日本語クイズです。子トラと一緒に、草原の穴から地下水脈、化石層、宝石の鉱脈、マグマ溜まりを経てマントルを目指します。

## 試遊する

[公開版をプレイ](https://kotora-pixel-dive.tarofractal.chatgpt.site) ｜ [地層の下見](https://kotora-pixel-dive.tarofractal.chatgpt.site/#strata)

[単体版をダウンロード](https://github.com/tarofractal/rare-tide/raw/refs/heads/main/Kotora-Strata.html)してブラウザで開くと、サーバーなしで遊べます。単体版はソロとCPU練習に対応します。オンライン対戦と今日の深度分布は公開版で利用できます。

- 「ひとりで潜る」で全8問、各20秒のクイズが始まります。回答ボタンか Enter で送信し、時間内なら誤答後も入力し直せます。
- ロープはマウスや指でドラッグできます。尻尾は振り子の動きに追従します。左側には全8問の進み具合を表示し、現在の問題を金色、終了した問題を水色で示します。右側の目盛りは降下に合わせて0〜4,000 mの現在位置を示します。降下後に正解のレア度を表示します。「あそび方」から、COMMONの横寝、UNCOMMONのうつ伏せ、RAREのクロスキック、EPICのハウスダンス、LEGENDARYのブレイクダンスを再生できます。
- 「地層の下見」からスライダーで全深度を確認できます。ゲーム後の「地層を見返す」では、到達地点までを自由にたどれます。
- ゲーム用に深さを圧縮しており、3,200 m でマントルに突入します。最高記録は 4,000 m です。
- タイトル左上のトロフィーから自己ベストと発見した地層を確認できます。記録は8問の終了時にブラウザ内に保存され、下見は含みません。

## シャボン乱闘

自分のキャラクターは常に手前です。足元に名前とHPが表示され、金色のリングと矢印が手番を示します。CPU練習では「1 対 1」と「4人乱戦」を選べます。

ホストは「部屋をつくる」で招待リンクか6文字のコードを共有します。参加者は同じ画面の「参加する」を押します。各自でキャラクター、帽子、背景を選べます。背景は手元だけに反映されます。

- 2〜4人で各100 HPから開始します。同じ部屋の全員に、送信前の回答も吹き出しで表示されます。手番終了で下書きは消えます。
- 初回と問題変更時の中央表示は約2.35秒です。演出後の回答時間は毎手番15秒。重複回答と不正解は時間内に再入力できます。
- 正解で泡が成長します。泡の中央に表示される破裂ダメージは1〜5 HPです。レアな正解ほど泡が大きくなります。全正解で次の問題に移っても泡の大きさを保ちます。
- 時間切れとパスで手番の人だけがダメージを受け、次の手番を1回休みます。泡の威力は1に戻ります。HPがゼロになると猫のおばけになり、最後の1人が勝ちます。
- RARE、EPIC、LEGENDARYはそれぞれゲージを1、2、3進めます。3つ貯まるたびに1 HP回復します（上限200）。自分のところで泡が破裂するとゲージは空になります。

## ソロの集計

- ソロの結果は日本時間の同じ出題日の全プレイが対象です。サーバーで8問の点数を再計算し、プレイごとのランダムなID、日付、深度だけを集計用に保存します。再送は重複集計しません。個人別の順位ではありません。

## 対戦と集計の開発

Node.js 24 で以下をプロジェクト直下から実行します。ローカルのSQLiteは起動ごとに初期化されます。

```sh
node scripts/bundle.mjs
node scripts/check.mjs
node scripts/dev.mjs --port 3000
```

[プレビュー](http://127.0.0.1:3000/) を2つのタブで開きます。単体版から問題と対戦ルールを取り込み、`worker/api.js` と結合して `worker/index.js` を生成します。公開環境ではWorkerとD1のDBバインディング、`drizzle/` のマイグレーションが必要です。サーバーは手番と期限を判定し、同時操作は部屋のリビジョンで検出します。

## 開発と確認

Node.js 20 以上と Python 3 を使います。追加パッケージは不要です。リポジトリ直下で実行してください。

```sh
npm test
npm run build
python3 -m http.server 8000 --directory dist
```

[ゲーム](http://localhost:8000/) または [地層の下見](http://localhost:8000/#strata) を開きます。静的ホスティングには `dist/` を配信してください。

- `src/index.html` に画面、ロープ操作、子トラと地層の描画、問題進行、効果音が入っています。
- `src/questions.js` に問題と解答、`src/quiz.js` に日替わり出題と採点があります。日本時間の午前0時に3セットを順に切り替えます。
- `tests/descent.test.mjs` では、8問の進行、日本語変換、ロープ、スマホ幅、レア度の演出、地層の下見、マントル到達を確認できます。
- `npm run build` は `dist/` を再生成します。ルートの単体版は更新しません。

## 採点

各正解に設定した重みを正解全体の重みで割り、推定回答率を求めます。パスと時間切れの降下距離は 0 m です。すでに到達した深さは維持されます。

| レア度 | 仮の回答確率 | 降下距離 |
| --- | --- | ---: |
| COMMON | 28%超 | 50 m |
| UNCOMMON | 22%超〜28% | 100 m |
| RARE | 12%超〜22% | 200 m |
| EPIC | 4.5%超〜12% | 350 m |
| LEGENDARY | 4.5%以下 | 500 m |

## 問題データの根拠

| 問題 | 確認先 |
| --- | --- |
| 都道府県の表記 | [国土地理院・全国の都道府県一覧](https://saigai.gsi.go.jp/jusho/download/index.html) |
| 海に接していない県 | [国立国会図書館レファレンス協同データベース](https://crd.ndl.go.jp/reference/detail?page=ref_view&id=1000053741) |
| 元素記号 | [米国国立標準技術研究所・周期表](https://www.nist.gov/system/files/documents/2019/07/10/nist_periodictable_june_2019-crop.pdf) |
| 山手線の停車駅 | [JR東日本・山手線路線図](https://www.jreast.co.jp/tokyomovinground/exhibition/hand2024/pdf/hand2025leaf.pdf) |
| 江戸幕府歴代将軍 | [カシオの資料に収録された歴代将軍一覧](https://www.casio.com/content/dam/casio/global/support/manuals/exword/pdf/003-ja/comb/XD-LP7500_JA.pdf) |
| 四国・九州 | [国土交通省・行政区域データ](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-v2_3.html) |
| 北海道の国立公園 | [環境省・国立公園一覧](https://www.env.go.jp/park/parks/index.html) |
| 太陽系の惑星 | [国立天文台・惑星の衛星一覧](https://www.nao.ac.jp/new-info/satellite.html) |
| 春の七草 | [農林水産省・春の七草を探してみよう](https://www.maff.go.jp/j/syokuiku/s_edufarm/kyouzai/pdf/ine_a_03.pdf) |
| 十二支 | [奈良文化財研究所のリポジトリにある金沢城研究](https://sitereports.nabunken.go.jp/files/attach/61/61349/86533_1_%E7%A0%94%E7%A9%B6%E7%B4%80%E8%A6%81%E9%87%91%E6%B2%A2%E5%9F%8E%E7%A0%94%E7%A9%B6%E7%AC%AC10%E5%8F%B7.pdf) |
| 硬貨の額面 | [造幣局・通常貨幣の製造](https://www.mint.go.jp/media/2025/02/r7_saiyo_all.pdf) |
| 七福神 | [新宿区・新宿山ノ手七福神めぐり](https://www.city.shinjuku.lg.jp/kanko/file03_00026.html) |
| 国連の公用語 | [国際連合・Official Languages](https://www.un.org/en/our-work/official-languages) |
| 二十四節気 | [国立天文台・暦要項](https://eco.mtk.nao.ac.jp/koyomi/yoko/2026/rekiyou262.html) |
| 月の和風名 | [国立国会図書館・月の異名](https://www.ndl.go.jp/koyomi/chapter3/s8.html) |
| チェスの駒 | [国際チェス連盟・競技規則](https://handbook.fide.com/chapter/e012023) |
| 五輪の色 | [国際オリンピック委員会・五輪マークの意味](https://www.olympics.com/ioc/faq/olympic-symbol-and-identity/what-is-the-meaning-of-the-olympic-rings) |

## 一般公開に向けて

1. 問題の追加と予約公開のために出題カレンダーをサーバーで管理する。現在は3セットを循環する。
2. 有効回答数と事前分布から答えの珍しさを推定し、その日の採点基準を固定する。
3. ソロのタイマー検証、投稿頻度の制限、別端末への記録同期を検討する。
4. モバイル実機の日本語IME、ソフトキーボードと音、および公開環境のSNSプレビューを確認する。
