---
cat_version: '0.3'
kind: tce
id: eternalia.author.tag-management-return.tce
status: confirmed
process: eternalia.author.tag-management-return
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.tag-management-return.pi"]
base_revision: 6e6cf229958b83af20188b7ddba180db6d883671
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: タグ管理の復帰と選択操作

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| return.success | 編集操作 | `入力.操作 == "復帰" かつ 入力.取得成功` | 1 | `出力.管理表示 = 偽; 出力.正規管理呼出 = 真; 出力.再取得 = 真; 出力.元入力保持 = 真; 出力.選択適合 = 真; 出力.候補適合 = 真; 出力.取得失敗 = 偽; 出力.親書込なし = 真; 出力.位置保持 = 真; 出力.取消入力保持 = 真` | CM-12/U23/ST-04/CM-02/AC-48/AC-58 |
| return.failure | 編集操作 | `入力.操作 == "復帰" かつ 入力.取得成功 == 偽` | 1 | `出力.管理表示 = 偽; 出力.正規管理呼出 = 真; 出力.再取得 = 真; 出力.元入力保持 = 真; 出力.選択適合 = 真; 出力.候補適合 = 真; 出力.取得失敗 = 真; 出力.親書込なし = 真; 出力.位置保持 = 真; 出力.取消入力保持 = 真` | CM-12/U23/ST-04/CM-02/AC-48/AC-58 |
| return.cancel | 編集操作 | `入力.操作 == "取消"` | 1 | `出力.管理表示 = 真; 出力.正規管理呼出 = 真; 出力.再取得 = 偽; 出力.元入力保持 = 真; 出力.選択適合 = 真; 出力.候補適合 = 真; 出力.取得失敗 = 偽; 出力.親書込なし = 真; 出力.位置保持 = 真; 出力.取消入力保持 = 真` | CM-12/U23/ST-04/CM-02/AC-48/AC-58 |
| selection | 編集操作 | `入力.操作 == "選択"` | 1 | `出力.管理表示 = 偽; 出力.正規管理呼出 = 偽; 出力.再取得 = 偽; 出力.元入力保持 = 真; 出力.選択適合 = 真; 出力.候補適合 = 真; 出力.取得失敗 = 偽; 出力.親書込なし = 真; 出力.位置保持 = 真; 出力.取消入力保持 = 真` | CM-12/U23/ST-04/CM-02/AC-48/AC-58 |
