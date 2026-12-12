---
kind: pi
id: eternalia.public.timeline-comparison-empty.pi
cat_version: '0.3'
status: confirmed
process: eternalia.public.timeline-comparison-empty
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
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
| 出力.全公開区分に出来事なし | 送信 | 真偽 | 必須 |
| 出力.公開出来事なし | 送信 | 真偽 | 必須 |
| 出力.未配置のみの区別 | 送信 | 真偽 | 必須 |
| 出力.区分リンク維持 | 送信 | 真偽 | 必須 |
| 出力.共通年0と選択復帰 | 送信 | 真偽 | 必須 |
| 出力.区分なしと全個別未選択の区別 | 送信 | 真偽 | 必須 |
| 出力.取得失敗と空状態の区別 | 送信 | 真偽 | 必須 |
| 出力.公開境界維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 空比較観測 |

## 制約
| 式 |
| --- |

日本語320px・英語1280px。基準区分を実効公開した合法なfixtureで、公開区分なし、全個別未選択で全件表示、選択範囲内出来事なし、全公開区分に出来事なし、未配置のみ、年0あり、選択変更・全選択復帰、正規区分リンク・空行（架空年なし）、取得失敗と再試行、未公開祖先の出来事・非公開開始前の区分の除外を実ブラウザで観測する。
