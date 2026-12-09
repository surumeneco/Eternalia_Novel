---
kind: tce
id: eternalia.ui.form-control-consistency.tce
cat_version: '0.3'
status: confirmed
process: eternalia.ui.form-control-consistency
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: f8fc8a3b4a4a5dc45f5c9cdddc878b003aec7d45
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.ui.form-control-consistency.pi"]
decision_ref: https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
---
# TCE: 共通フォーム入力面

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| form.consistency | 入力面閲覧 | `入力.断面 == "入力面"` | 1 | `出力.同役割の枠と余白 = 真; 出力.入力境界の視認性 = 真; 出力.ラベル間隔 = 真; 出力.狭幅収容 = 真; 出力.入力状態維持 = 真` | 220 U02、230 §6、420 A-DS02/A-DS05 |
