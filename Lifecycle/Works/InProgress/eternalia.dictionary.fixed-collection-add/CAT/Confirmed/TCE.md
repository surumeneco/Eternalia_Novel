---
kind: tce
id: eternalia.dictionary.fixed-collection-add.tce
cat_version: '0.3'
status: confirmed
process: eternalia.dictionary.fixed-collection-add
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 86089ff76b033f12ac3b5315e44861daee2917c1
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.dictionary.fixed-collection-add.pi"]
decision_ref: https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
---
# TCE: 先頭・末尾からの追加

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| add | 追加操作確認 | `入力.対象断面 == "辞書編集の四集合"` | 1 | `出力.文字追加 = 真; 出力.品詞追加 = 真; 出力.意味追加 = 真; 出力.語源追加 = 真; 出力.既存入力保持 = 真; 出力.空集合の単一入口 = 真` | U02、220 §1.1、320 RepeatCollection、A-LC01、LG-02/05/06/11 |
