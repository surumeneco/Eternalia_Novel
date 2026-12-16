---
cat_version: '0.3'
kind: domain-spec
id: eternalia.reader.timeline-keyboard.visibility
status: draft
process: eternalia.reader.timeline-keyboard
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: dc20ff3521feb21fbb6dc79d97b3a72ad9725b0b
refs: ["eternalia.reader.timeline-keyboard.pi", "eternalia.reader.timeline-keyboard.tce"]
semantic_contract: markdown-v2
language: ja
---

# Domain Specification: eternalia.reader.timeline-keyboard.visibility

## 対象

| Ref | Aspect |
| --- | --- |
| eternalia.reader.timeline-keyboard | 公開年表上の操作対象と表示範囲 |

## 規則

| ID | 条件 | 要求 | 検証 |
| --- | --- | --- | --- |
| focus.option.exposure | 矢印キーで候補を移動 | 入力欄の焦点と確定前の基準を保ち、現在候補の表示と支援技術向けの移動先が一致する。前後の候補に移ってもリストや画面の外に隠れない。 | 実ブラウザで候補のID、強調表示、表示領域、重なりを確認。長い一覧で上下移動と折返し、絞込後の再表示、取消・確定を確認する。 |
| focus.link.exposure | Tab または Shift+Tab で見出し・出来事リンクへ移動 | 焦点が対応するリンクに移り、固定列・見出しに操作面を隠されずに識別して操作できる。横移動は表内に限る。 | 公開区分と出来事の順序から移動先を求め、各キー操作後の焦点、画面と表の可視領域、重なり、ページ幅を照合する。320/390/768/1280px、拡大、長い名称も含む。 |
