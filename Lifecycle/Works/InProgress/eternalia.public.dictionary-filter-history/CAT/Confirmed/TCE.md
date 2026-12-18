---
kind: tce
id: eternalia.public.dictionary-filter-history.tce
cat_version: '0.3'
status: confirmed
process: eternalia.public.dictionary-filter-history
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
base_revision: 486b779f8fee8ef767abf00cbcd628d66329fee8
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.dictionary-filter-history.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 辞書の検索条件と一覧への復帰

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| back | 単語一覧表示 | `入力.操作 == "詳細から戻る"` | 1 | `出力.検索語あり = 真; 出力.品詞あり = 真; 出力.一覧 = "該当語"` | 320 R15/§4.2、100 LG-05/07/11、A-RD04/A-RD11/A-CW06 |
| reload | 単語一覧表示 | `入力.操作 == "再読込"` | 1 | `出力.検索語あり = 真; 出力.品詞あり = 真; 出力.一覧 = "該当語"` | 320 R15/§4.2、100 LG-05/07/11、A-RD04/A-RD11/A-CW06 |
| direct | 単語一覧表示 | `入力.操作 == "条件付きURL"` | 1 | `出力.検索語あり = 真; 出力.品詞あり = 真; 出力.一覧 = "該当語"` | 320 R15/§4.2、100 LG-05/07/11、A-RD04/A-RD11/A-CW06 |
| clear | 単語一覧表示 | `入力.操作 == "条件解除"` | 1 | `出力.検索語あり = 偽; 出力.品詞あり = 偽; 出力.一覧 = "全語"` | 320 R15/§4.2、100 LG-05/07/11、A-RD04/A-RD11/A-CW06 |
| change | 単語一覧表示 | `入力.操作 == "別言語へ移動"` | 1 | `出力.検索語あり = 偽; 出力.品詞あり = 偽; 出力.一覧 = "別言語"` | 320 R15/§4.2、100 LG-05/07/11、A-RD04/A-RD11/A-CW06 |
