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
# TCE: 設定・メモの選択順と明示保存

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| tip.add | タグ編集 | `入力.編集先 == "設定" かつ 入力.操作 == "末尾追加"` | 1 | `出力.表示列 = "追加後"; 出力.保存列 = "変更前"` | CM-12/ST-04/CM-02/AC-48/AC-58 |
| tip.remove | タグ編集 | `入力.編集先 == "設定" かつ 入力.操作 == "途中解除"` | 1 | `出力.表示列 = "解除後"; 出力.保存列 = "変更前"` | CM-12/ST-04/CM-02/AC-48/AC-58 |
| tip.again | タグ編集 | `入力.編集先 == "設定" かつ 入力.操作 == "再追加"` | 1 | `出力.表示列 = "再追加後"; 出力.保存列 = "変更前"` | CM-12/ST-04/CM-02/AC-48/AC-58 |
| tip.save | タグ編集 | `入力.編集先 == "設定" かつ 入力.操作 == "保存"` | 1 | `出力.表示列 = "再追加後"; 出力.保存列 = "選択順"` | CM-12/ST-04/CM-02/AC-48/AC-58 |
| tip.open | タグ編集 | `入力.編集先 == "設定" かつ 入力.操作 == "再表示"` | 1 | `出力.表示列 = "再追加後"; 出力.保存列 = "選択順"` | CM-12/ST-04/CM-02/AC-48/AC-58 |
| memo.add | タグ編集 | `入力.編集先 == "メモ" かつ 入力.操作 == "末尾追加"` | 1 | `出力.表示列 = "追加後"; 出力.保存列 = "変更前"` | CM-12/ST-04/CM-02/AC-48/AC-58 |
| memo.remove | タグ編集 | `入力.編集先 == "メモ" かつ 入力.操作 == "途中解除"` | 1 | `出力.表示列 = "解除後"; 出力.保存列 = "変更前"` | CM-12/ST-04/CM-02/AC-48/AC-58 |
| memo.again | タグ編集 | `入力.編集先 == "メモ" かつ 入力.操作 == "再追加"` | 1 | `出力.表示列 = "再追加後"; 出力.保存列 = "変更前"` | CM-12/ST-04/CM-02/AC-48/AC-58 |
| memo.save | タグ編集 | `入力.編集先 == "メモ" かつ 入力.操作 == "保存"` | 1 | `出力.表示列 = "再追加後"; 出力.保存列 = "選択順"` | CM-12/ST-04/CM-02/AC-48/AC-58 |
| memo.open | タグ編集 | `入力.編集先 == "メモ" かつ 入力.操作 == "再表示"` | 1 | `出力.表示列 = "再追加後"; 出力.保存列 = "選択順"` | CM-12/ST-04/CM-02/AC-48/AC-58 |
