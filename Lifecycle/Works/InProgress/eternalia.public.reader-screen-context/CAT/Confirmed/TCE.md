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
# TCE: 必要取得範囲と読者動作維持

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| screen.context | 読者画面取得 | `入力.断面 == "正規読者画面"` | 1 | `出力.画面取得件数 = 17; 出力.対象文書とメタデータ = 真; 出力.実SQL取得範囲 = 真; 出力.公開境界 = 真; 出力.画面内容維持 = 真; 出力.全件取得除去 = 真; 出力.年表公開概要 = 真; 出力.年表短文表示 = 真; 出力.年表比較維持 = 真; 出力.年表公開境界 = 真` | 230 §5、310 §5.1、320 §2/R19/§4.2.2、PB-02/03/05/06/10–19、TL-03/04、A-RD12 |
