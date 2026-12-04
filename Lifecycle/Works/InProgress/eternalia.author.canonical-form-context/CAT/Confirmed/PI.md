---
cat_version: '0.3'
kind: pi
id: eternalia.author.canonical-form-context.pi
status: confirmed
process: eternalia.author.canonical-form-context
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: 02e281c151a03e4b0761727d716a749e01549388
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 正規フォームの実表示観測

全12種の正規作成と正規編集を認証済みの同一シリーズ階層 fixture で開く。種別表示適合は作成種別の表示テキストと無効セレクタの不存在、所属表示適合は必要親の名前・順序と不要なシリーズ再選択の不存在、書込みなしは画面を開くだけでPOST/PATCH/DELETE等が発生しないことを全フォームで実DOMと要求記録から観測する。fixtureの境界であり全データ値の証明ではない。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{全正規フォーム} | 必須 |
| 出力.種別表示適合 | 送信 | 真偽 | 必須 |
| 出力.所属表示適合 | 送信 | 真偽 | 必須 |
| 出力.書込みなし | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| operate | 受付 | 編集操作 |

## 制約
| 式 |
| --- |
