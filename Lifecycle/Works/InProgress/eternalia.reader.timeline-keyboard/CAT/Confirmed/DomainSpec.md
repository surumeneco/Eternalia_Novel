---
cat_version: '0.3'
kind: domain-spec
id: eternalia.reader.timeline-keyboard.visibility
status: confirmed
process: eternalia.reader.timeline-keyboard
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: d1c1ef95c76d1f023de13757d5d1fbfed5ec4aed
refs: ["eternalia.reader.timeline-keyboard.pi", "eternalia.reader.timeline-keyboard.tce"]
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---

# Domain Specification: eternalia.reader.timeline-keyboard.visibility

## 対象

| Ref | Aspect |
| --- | --- |
| eternalia.reader.timeline-keyboard | 公開年表上の操作対象と表示範囲 |

## 規則

| ID | 条件 | 要求 | 検証 | 責務 |
| --- | --- | --- | --- | --- |
| focus.option.exposure | 候補一覧の展開中 | 現在候補の強調部分を候補リストと画面の内側に表示し、短い表の端で切れないようにする。実ブラウザで候補の表示位置、クリッピング、重なりを検査する。長い一覧・折返し・絞込み・再表示・拡大時も対象とする。 | cat:check/option-exposure | domain-conformance |
| focus.link.exposure | 表内の見出し・出来事リンクにフォーカスがある間 | 固定列や見出しで操作面を覆わない。横スクロールは表内に限る。各リンクの画面と表内の可視領域、重なり、ページ幅を照合。320/390/768/1280px、拡大、長い名称を含める。 | cat:check/link-exposure | domain-conformance |
