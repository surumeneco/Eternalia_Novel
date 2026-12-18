---
kind: tce
id: eternalia.public.reader-screen-context.tce
cat_version: '0.3'
status: confirmed
process: eternalia.public.reader-screen-context
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: 5bf820001df22824a243f5d9e645f9df8ca09a42
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.reader-screen-context.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 公開画面の取得範囲と閲覧拒否

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| reader.chapter | 公開資料を開く | `入力.要求 == "章詳細"` | 1 | `出力.応答 = 200; 出力.本文あり = 真` | 230 §5、310 §5.1、320 §2/R19/§4.2.2、PB-02/03/05/06/10–19、TL-03/04、A-RD12 |
| reader.timeline | 公開資料を開く | `入力.要求 == "年表"` | 1 | `出力.応答 = 200; 出力.本文あり = 真` | 230 §5、310 §5.1、320 §2/R19/§4.2.2、PB-02/03/05/06/10–19、TL-03/04、A-RD12 |
| reader.hidden | 公開資料を開く | `入力.要求 == "非公開設定"` | 1 | `出力.応答 = 404; 出力.本文あり = 偽` | 230 §5、310 §5.1、320 §2/R19/§4.2.2、PB-02/03/05/06/10–19、TL-03/04、A-RD12 |
| reader.scheduled | 公開資料を開く | `入力.要求 == "公開前"` | 1 | `出力.応答 = 404; 出力.本文あり = 偽` | 230 §5、310 §5.1、320 §2/R19/§4.2.2、PB-02/03/05/06/10–19、TL-03/04、A-RD12 |
| reader.foreign | 公開資料を開く | `入力.要求 == "別シリーズ"` | 1 | `出力.応答 = 404; 出力.本文あり = 偽` | 230 §5、310 §5.1、320 §2/R19/§4.2.2、PB-02/03/05/06/10–19、TL-03/04、A-RD12 |
