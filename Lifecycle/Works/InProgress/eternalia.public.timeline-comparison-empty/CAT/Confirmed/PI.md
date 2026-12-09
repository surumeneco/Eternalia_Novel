---
kind: pi
id: eternalia.public.timeline-comparison-empty.pi
cat_version: '0.3'
status: confirmed
process: eternalia.public.timeline-comparison-empty
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 898339fbeff321a4bb559d552c6ab59499f808e7
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 公開比較年表の空状態観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{空比較状態} | 必須 |
| 出力.未換算のみの空比較 | 送信 | 真偽 | 必須 |
| 出力.公開出来事なし | 送信 | 真偽 | 必須 |
| 出力.区分リンク維持 | 送信 | 真偽 | 必須 |
| 出力.共通年0と選択復帰 | 送信 | 真偽 | 必須 |
| 出力.区分なし選択なし | 送信 | 真偽 | 必須 |
| 出力.公開境界維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 空比較観測 |

## 制約
| 式 |
| --- |

日本語320px・英語1280px。公開区分なし、区分未選択、公開イベントなし、換算不能のみ、共通年0あり、選択変更・全選択復帰、未公開祖先のイベント除外を実ブラウザで観測する。
