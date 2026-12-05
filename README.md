# レア釣り航海

珍しい答えで、海の大物を釣り上げよう。夕暮れの海でいかだから始める、1日8問の日本語デイリークイズです。

## 起動と配信

ZIPを展開し、展開先で以下を実行します。ビルド済みのゲームは `dist/` に入っています。

```sh
python3 -m http.server 8000 --directory dist
```

ブラウザで [http://localhost:8000/](http://localhost:8000/) を開きます。公開時は `dist/` の内容を静的ホスティングに配置してください。結果のコピーとSNS共有は、HTTPSの配信URLで利用できます。

画面やロジックを変更した場合はNode.js 20以上で `npm run build` を実行してください。外部のJavaScript依存はありません。アートを再生成するときはPillowを入れたPythonで `python3 scripts/draw-art.py` を実行します。

## 遊び方

- 日本時間の0時に問題を更新します。3セット、24問から毎日同じ8問が出ます。
- 各問題は20秒です。日本語で答えを入力して「釣る」かEnterで送信します。誤答後は時間内に答え直せます。
- 残り8秒でサメが近づき、時間切れで船が沈没します。スコアが0になり、次の問題はいかだから再出発です。
- COMMONは空き缶やブーツが「からん……」と上がります。大物ほど糸を巻く時間が長くなり、RARE以上は船と釣り人が踏ん張ってから「よいしょ！」と水面を割ります。その後に答え、魚、加点を表示します。
- 珍しい正解ほど、光、ピクセルの粒子、水面の波紋とジングルが強まります。LEGENDARYには金色の光と重低音を重ねます。設定でサウンドと画面の揺れ・アニメーションを抑えられます。
- タイトルの「演出を試す」から、5段階の釣り演出と6種類の船・景色を見られます。初めて釣ったものは「釣果図鑑」に記録されます。
- LEGENDARYの釣果はシーラカンス、リュウグウノツカイ、シロナガスクジラです。全11種の釣果を、正解した問題の順番とレア度で決めます。
- 航海スコアに応じて、船、海域、計器が6段階で変わります。次の船に必要なポイントは航海中と結果画面で確認できます。
- 結果画面には釣果、回答、レア度、得点と到達した船を表示します。結果のコピー、X・LINE共有、再挑戦ができます。共有文に回答は含めません。
- 記録はこの釣り版での航海から始まります。サウンドとアニメーションの設定を調整できます。

## 採点

各正解の仮の重みを正解全体の重みで割り、確率を求めます。自己情報量 `−log₂ P(a)` の閾値でレア度を決めます。パス・時間切れは0pt、最大スコアは4,000ptです。回答確率はデモ用の推定値です。

| レア度 | 仮の回答確率 | ポイント |
| --- | --- | ---: |
| COMMON | 28%超 | 50 |
| UNCOMMON | 22%超〜28% | 100 |
| RARE | 12%超〜22% | 200 |
| EPIC | 4.5%超〜12% | 350 |
| LEGENDARY | 4.5%以下 | 500 |

| 船 | 必要スコア |
| --- | ---: |
| いかだ | 0 pt |
| 木造船 | 100 pt |
| ヨット | 600 pt |
| 漁船 | 1,150 pt |
| 豪華客船 | 1,750 pt |
| 戦艦 | 2,550 pt |

## ソースとアート

| 場所 | 内容 |
| --- | --- |
| `src/app.js`、`src/index.html`、`src/style.css` | 出題、IME、タイマー、釣果、船ランク、結果画面と共有 |
| `src/questions.js`、`src/quiz.js` | 問題データと採点 |
| `src/fishing.js` | 船と釣果のデータ |
| `src/scene/` | 海、船、竿と釣り糸、引き上げと船の成長のCanvas描画 |
| `src/history.js`、`src/sound.js` | 端末内のプレイ記録とWeb Audioの効果音 |
| `art-source/`、`scripts/draw-art.py` | 背景・伝説の大物の原画と配信用アートの生成処理 |
| `dist/`、`tests/`、`VERIFICATION.md` | 配信版、動作検証用のコードと検証結果 |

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
3. ランキング、友人対戦、別端末の記録同期を追加する際は、採点と制限時間をサーバー側でも検証する。
4. モバイル実機の日本語IME、ソフトキーボードと音、および公開環境のSNSプレビューを確認する。
