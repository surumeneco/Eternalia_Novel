---
cat_version: '0.3'
kind: tce
id: eternalia.author.tag-picker.tce
status: draft
process: eternalia.author.tag-picker
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: ["eternalia.author.tag-picker.pi", "eternalia.author.tag-picker.rules"]
base_revision: 21804af5bcddc7aa183fc02ccdb5b67b5cd11e10
semantic_contract: markdown-v2
language: ja
---
# TCE: タグ候補再取得時の編集保護

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| refresh.success | タグ操作 | `入力.操作 == "再取得" かつ 入力.取得結果 == "成功" かつ 入力.シリーズ == 入力.応答シリーズ` | 1 | `出力.編集データ = 入力.編集データ; 出力.選択タグ = 入力.選択タグ; 出力.候補 = 入力.最新候補; 出力.取得失敗 = 偽; 出力.管理表示 = 入力.管理表示` | CM-12/U23/ST-04/CM-02 |
| refresh.failure | タグ操作 | `入力.操作 == "再取得" かつ (入力.取得結果 == "失敗" または 入力.シリーズ != 入力.応答シリーズ)` | 1 | `出力.編集データ = 入力.編集データ; 出力.選択タグ = 入力.選択タグ; 出力.候補 = 入力.旧候補; 出力.取得失敗 = 真; 出力.管理表示 = 入力.管理表示` | CM-12/U23/ST-04/CM-02 |
| manage.open | タグ操作 | `入力.操作 == "管理呼出"` | 1 | `出力.編集データ = 入力.編集データ; 出力.選択タグ = 入力.選択タグ; 出力.候補 = 入力.旧候補; 出力.取得失敗 = 入力.取得失敗; 出力.管理表示 = 真` | CM-12/U23/ST-04/CM-02 |
| manage.cancel | タグ操作 | `入力.操作 == "復帰取消"` | 1 | `出力.編集データ = 入力.編集データ; 出力.選択タグ = 入力.選択タグ; 出力.候補 = 入力.旧候補; 出力.取得失敗 = 入力.取得失敗; 出力.管理表示 = 真` | CM-12/U23/ST-04/CM-02 |
| manage.return.success | タグ操作 | `入力.操作 == "復帰許可" かつ 入力.取得結果 == "成功" かつ 入力.シリーズ == 入力.応答シリーズ` | 1 | `出力.編集データ = 入力.編集データ; 出力.選択タグ = 入力.選択タグ; 出力.候補 = 入力.最新候補; 出力.取得失敗 = 偽; 出力.管理表示 = 偽` | CM-12/U23/ST-04/CM-02 |
| manage.return.failure | タグ操作 | `入力.操作 == "復帰許可" かつ (入力.取得結果 == "失敗" または 入力.シリーズ != 入力.応答シリーズ)` | 1 | `出力.編集データ = 入力.編集データ; 出力.選択タグ = 入力.選択タグ; 出力.候補 = 入力.旧候補; 出力.取得失敗 = 真; 出力.管理表示 = 偽` | CM-12/U23/ST-04/CM-02 |
| tag.add | タグ操作 | `入力.操作 == "追加"` | 1 | `出力.編集データ = 入力.編集データ; 出力.選択タグ = 列追加(入力.選択タグ, 入力.対象タグ); 出力.候補 = 入力.旧候補; 出力.取得失敗 = 入力.取得失敗; 出力.管理表示 = 入力.管理表示` | CM-12/U23/ST-04/CM-02 |
| tag.remove | タグ操作 | `入力.操作 == "解除"` | 1 | `出力.編集データ = 入力.編集データ; 出力.選択タグ = 添字内包(入力.選択タグ, "i", DifferentTag(列参照(入力.選択タグ, local.i), 入力.対象タグ), 列参照(入力.選択タグ, local.i)); 出力.候補 = 入力.旧候補; 出力.取得失敗 = 入力.取得失敗; 出力.管理表示 = 入力.管理表示` | CM-12/U23/ST-04/CM-02 |
