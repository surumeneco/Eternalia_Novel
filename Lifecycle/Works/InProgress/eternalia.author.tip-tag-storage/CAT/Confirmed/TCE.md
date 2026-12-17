---
cat_version: '0.3'
kind: tce
id: eternalia.author.tip-tag-storage.tce
status: confirmed
process: eternalia.author.tip-tag-storage
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.tip-tag-storage.pi"]
base_revision: 945e18eebda6966b2eafd229834298183f8a3532
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: 設定の作成・更新ごとの保存内容と拒否

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| create.valid | 設定作成 | `入力.タグ列 == "有効"` | 1 | `出力.結果 = "保存"; 出力.保存内容 = "入力順"` | CM-12、ST-04、AC-48 |
| create.duplicate | 設定作成 | `入力.タグ列 == "重複"` | 1 | `出力.結果 = "bad-request"; 出力.保存内容 = "未作成"` | CM-12、ST-04、AC-48 |
| create.malformed | 設定作成 | `入力.タグ列 == "形式不正"` | 1 | `出力.結果 = "bad-request"; 出力.保存内容 = "未作成"` | CM-12、ST-04、AC-48 |
| edit.valid | 設定更新 | `入力.タグ列 == "有効"` | 1 | `出力.結果 = "保存"; 出力.保存内容 = "入力順"` | CM-12、ST-04、AC-48 |
| edit.duplicate | 設定更新 | `入力.タグ列 == "重複"` | 1 | `出力.結果 = "bad-request"; 出力.保存内容 = "変更前"` | CM-12、ST-04、AC-48 |
| edit.malformed | 設定更新 | `入力.タグ列 == "形式不正"` | 1 | `出力.結果 = "bad-request"; 出力.保存内容 = "変更前"` | CM-12、ST-04、AC-48 |
