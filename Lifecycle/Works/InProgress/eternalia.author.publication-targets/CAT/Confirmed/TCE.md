---
kind: tce
id: eternalia.author.publication-targets.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.publication-targets
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 9d0599a7c6a14e1de56c3873a40c15643f3e3466
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.publication-targets.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 操作の一意性・確認対象と正規経路

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| targets | 対象確認 | `入力.対象断面 == "全12種の非公開対象と公開版なし"` | 1 | `出力.個別操作一意 = 真; 出力.管理行操作一意 = 真; 出力.全種別個別所属 = 真; 出力.全種別管理行所属 = 真; 出力.取消無変更 = 真; 出力.正規経路 = 真` | 320 §4.3/5、U09/U17/U26、PB-06/16/18、A-PB07/08、R-07 |
