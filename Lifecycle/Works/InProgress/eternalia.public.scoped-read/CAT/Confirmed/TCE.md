---
kind: tce
id: eternalia.public.scoped-read.tce
cat_version: '0.3'
status: confirmed
process: eternalia.public.scoped-read
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01e5PvThGlVGx/view
base_revision: f7b1e974eb7e448e3d6c55a7775278414ead2f2a
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.scoped-read.pi"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 公開読取の必要取得範囲

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| public.scoped | 公開読取 | `入力.断面 == "公開五経路"` | 1 | `出力.公開応答一致 = 真; 出力.実効公開境界 = 真; 出力.公開参照一致 = 真; 出力.個別取得範囲 = 真; 出力.祖先取得範囲 = 真; 出力.シリーズ取得範囲 = 真; 出力.新着取得範囲 = 真; 出力.ツリー取得範囲 = 真; 出力.下書き列取得数 = 0` | 230 §5、310 §5.1、PB-02/03/05/06/10–19、ST-05、LG-06 |
