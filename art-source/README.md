# アート素材

横から見た夕暮れの海に8ビット風の船と釣り人を重ね、波、鳥、浮き、竿と糸をCanvasで動かします。背景および伝説の大物の原画はこのプロジェクト用に画像生成で制作しました。

| 原画 | 使用範囲 |
| --- | --- |
| `fishing/sunset.png` | 黄昏の水平線、点りはじめた星、金色の夕日と波の反射。人物や船のいない横長の背景 |
| `fishing/legendary.png` | シーラカンス、リュウグウノツカイ、シロナガスクジラの透過スプライトの原画 |

配信用の背景は原画を空と海に切り分け、幅672ピクセルのWebPに整えます。伝説の大物は各スプライトを切り出して輪郭の透過を調整し、最近傍法で縮小します。PC・スマートフォンの描画は `image-rendering: pixelated` を使用します。

| 配信用素材 | 内容 |
| --- | --- |
| `dist/assets/boats/` | いかだから戦艦まで6隻。いかだ83×28px、戦艦258×96px |
| `dist/assets/fish/` | 11種の釣果。伝説の大物3種は切り出した原画を使用 |
| `dist/assets/angler.png` | 20×27pxの釣り人のポーズが3コマ |
| `dist/assets/ocean-sky.webp`、`dist/assets/ocean-water.webp` | 空と海 |
| `dist/assets/tide-mark.png` | ロゴの魚 |
| `dist/assets/icons.png` | 操作用アイコン |

船のシルエット、釣り人、ロゴ、8種の釣果のピクセルは `scripts/draw-art.py` で描いています。
