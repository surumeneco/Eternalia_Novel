---
cat_version: '0.3'
kind: tce
id: eternalia.dictionary.duplicate-editor-handoff.tce
status: draft
process: eternalia.dictionary.duplicate-editor-handoff
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://github.com/surumeneco/Eternalia_Novel/issues/209
refs: ["eternalia.dictionary.duplicate-editor-handoff.pi"]
base_revision: aafcfb5a9e8ac643eb8cf9052697b9bde462773e
semantic_contract: markdown-v2
language: ja
---
# TCE: 成立時だけ移行し、それ以外では元入力保持

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| create.success | 同綴拒否 | `入力.経路 == "新規" and 入力.条件 == "成立"` | 1 | `出力.画面 = "衝突先"; 出力.意味内容一致 = 真; 出力.元入力保持 = 偽; 出力.成功表示 = 真; 出力.追加書込なし = 真` | LG-08/#209 |
| create.missing | 同綴拒否 | `入力.経路 == "新規" and 入力.条件 == "対象欠落"` | 1 | `出力.画面 = "元入力"; 出力.意味内容一致 = 偽; 出力.元入力保持 = 真; 出力.成功表示 = 偽; 出力.追加書込なし = 真` | LG-08/#209 |
| create.limit | 同綴拒否 | `入力.経路 == "新規" and 入力.条件 == "上限超過"` | 1 | `出力.画面 = "元入力"; 出力.意味内容一致 = 偽; 出力.元入力保持 = 真; 出力.成功表示 = 偽; 出力.追加書込なし = 真` | LG-08/#209 |
| create.nav-fail | 同綴拒否 | `入力.経路 == "新規" and 入力.条件 == "遷移拒否"` | 1 | `出力.画面 = "元入力"; 出力.意味内容一致 = 偽; 出力.元入力保持 = 真; 出力.成功表示 = 偽; 出力.追加書込なし = 真` | LG-08/#209 |
| create.read-fail | 同綴拒否 | `入力.経路 == "新規" and 入力.条件 == "再取得失敗"` | 1 | `出力.画面 = "元入力"; 出力.意味内容一致 = 偽; 出力.元入力保持 = 真; 出力.成功表示 = 偽; 出力.追加書込なし = 真` | LG-08/#209 |
| create.changed | 同綴拒否 | `入力.経路 == "新規" and 入力.条件 == "送信後変更"` | 1 | `出力.画面 = "元入力"; 出力.意味内容一致 = 偽; 出力.元入力保持 = 真; 出力.成功表示 = 偽; 出力.追加書込なし = 真` | LG-08/#209 |
| rename.success | 同綴拒否 | `入力.経路 == "改名" and 入力.条件 == "成立"` | 1 | `出力.画面 = "衝突先"; 出力.意味内容一致 = 真; 出力.元入力保持 = 偽; 出力.成功表示 = 真; 出力.追加書込なし = 真` | LG-08/#209 |
| rename.missing | 同綴拒否 | `入力.経路 == "改名" and 入力.条件 == "対象欠落"` | 1 | `出力.画面 = "元入力"; 出力.意味内容一致 = 偽; 出力.元入力保持 = 真; 出力.成功表示 = 偽; 出力.追加書込なし = 真` | LG-08/#209 |
| rename.limit | 同綴拒否 | `入力.経路 == "改名" and 入力.条件 == "上限超過"` | 1 | `出力.画面 = "元入力"; 出力.意味内容一致 = 偽; 出力.元入力保持 = 真; 出力.成功表示 = 偽; 出力.追加書込なし = 真` | LG-08/#209 |
| rename.nav-fail | 同綴拒否 | `入力.経路 == "改名" and 入力.条件 == "遷移拒否"` | 1 | `出力.画面 = "元入力"; 出力.意味内容一致 = 偽; 出力.元入力保持 = 真; 出力.成功表示 = 偽; 出力.追加書込なし = 真` | LG-08/#209 |
| rename.read-fail | 同綴拒否 | `入力.経路 == "改名" and 入力.条件 == "再取得失敗"` | 1 | `出力.画面 = "元入力"; 出力.意味内容一致 = 偽; 出力.元入力保持 = 真; 出力.成功表示 = 偽; 出力.追加書込なし = 真` | LG-08/#209 |
| rename.changed | 同綴拒否 | `入力.経路 == "改名" and 入力.条件 == "送信後変更"` | 1 | `出力.画面 = "元入力"; 出力.意味内容一致 = 偽; 出力.元入力保持 = 真; 出力.成功表示 = 偽; 出力.追加書込なし = 真` | LG-08/#209 |
