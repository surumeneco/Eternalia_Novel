---
cat_version: '0.3'
kind: tce
id: eternalia.author.tag-selection-order.tce
status: confirmed
process: eternalia.author.tag-selection-order
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.tag-selection-order.pi"]
base_revision: ea595e1a8b5bf7a76603653e04afb2fe3144644b
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: 共通のタグを選択し保存する

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| shared | 共通タグ編集 | `入力.操作 == "共用"` | 1 | `出力.設定追加 = 真; 出力.設定残順 = 真; 出力.設定再追加 = 真; 出力.設定入力保持 = 真; 出力.設定保存順 = 真; 出力.設定再表示 = 真; 出力.設定候補分離 = 真; 出力.メモ追加 = 真; 出力.メモ残順 = 真; 出力.メモ再追加 = 真; 出力.メモ入力保持 = 真; 出力.メモ保存順 = 真; 出力.メモ再表示 = 真; 出力.メモ候補分離 = 真; 出力.公開名順 = 真; 出力.未公開保護 = 真; 出力.メモ非公開 = 真` | CM-12/ST-04/CM-02/AC-48/AC-58 |
