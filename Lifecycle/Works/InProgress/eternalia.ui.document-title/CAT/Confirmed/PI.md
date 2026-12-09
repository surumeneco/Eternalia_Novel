---
kind: pi
id: eternalia.ui.document-title.pi
cat_version: '0.3'
status: confirmed
process: eternalia.ui.document-title
source_refs:
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: f39293bf2bd126a49606d11a0b6e300cc864490d
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
---
# PI: 文書タイトルの取得と観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{文書タイトル識別} | 必須 |
| 出力.公開画面タイトル | 送信 | 真偽 | 必須 |
| 出力.作者画面タイトル | 送信 | 真偽 | 必須 |
| 出力.SSRタイトル | 送信 | 真偽 | 必須 |
| 出力.遷移言語追従 | 送信 | 真偽 | 必須 |
| 出力.拒否画面タイトル | 送信 | 真偽 | 必須 |
| 出力.公開秘匿維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 文書タイトル観測 |

## 制約
| 式 |
| --- |

匿名/合成作者、公開4領域・個別管理、未公開/不存在、JS無効SSR、SPA遷移・日英切替、公開済み章の異なる下書き名称を実際に観測。別途同一の63画面・130状態のaxe-core再走査で対象見出しとタイトルの一致、非空タイトル、他ルール・横はみ出しを診断する。
