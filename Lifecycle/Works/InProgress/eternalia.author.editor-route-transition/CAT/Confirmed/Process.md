---
kind: process
id: eternalia.author.editor-route-transition
cat_version: '0.3'
status: confirmed
process: eternalia.author.editor-route-transition
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: c953a42c97c0898d79a0bbdb717f9ce2cfe7fd53
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.editor-route-transition.pi", "eternalia.author.editor-route-transition.tce"]
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 正規作者編集対象の遷移境界

100 ST-02（設定項目の独立編集）、ST-03、200の正規編集対象・未保存入力保護、400 AC-50/R-06（意図した操作のみ反映・入力消失なし）の既存要件を、設定から設定項目への遷移に対して具体化する。遷移が確定してURLが新規対象の正規パスとなった後、新対象の読込が完了するまで、旧対象の編集入力・保存操作を受け付けない。新対象の編集が可能になった後、その対象を独立編集し、保存した本文と改訂を読戻せる。親設定および公開版は変更しない。既存の未保存離脱取消・同綴引継ぎ・章プレビュー・認可・公開操作の意味は変更しない。待機中の物理UI方式は実装判断。固定fixtureの実ブラウザ/HTTP/DB観測断面であり、全製品InterfaceやCapabilityの閉集合証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.editor-route-transition.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain |
| --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 独立編集 | eternalia.author.editor-route-transition.pi/observe |
