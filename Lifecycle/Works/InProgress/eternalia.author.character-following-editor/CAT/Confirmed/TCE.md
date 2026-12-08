---
kind: tce
id: eternalia.author.character-following-editor.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.character-following-editor
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 20beb1d3b00e36a892633d860e87eb017749e449
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.character-following-editor.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 最大120文字の後続関係編集

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| following.edit | 後続関係編集 | `入力.断面 == "後続関係編集"` | 1 | `出力.最大件数時の後続欄限定 = 真; 出力.選択元と後続先の識別 = 真; 出力.入力と関係の保存維持 = 真` | 320 E09/§4.2、420 A-LC02/03 |
