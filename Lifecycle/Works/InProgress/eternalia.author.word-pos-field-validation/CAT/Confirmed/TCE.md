---
kind: tce
id: eternalia.author.word-pos-field-validation.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.word-pos-field-validation
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: f4674d372ec82d5329e952b265a2d372122cb0e4
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.word-pos-field-validation.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 品詞選択の拒否・訂正

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | ---: | --- | --- |
| fields | 品詞入力検証 | `入力.断面 == "単語作成と意味編集"` | 1 | `出力.欄別修正案内 = 真; 出力.不正時送信なし = 真; 出力.入力保持 = 真; 出力.訂正後保存 = 真; 出力.公開版維持 = 真; 出力.空意味許容 = 真; 出力.空マスタ案内 = 真` | LG-05/11、320 E10/§5、A-ED07 |
