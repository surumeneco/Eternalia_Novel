---
cat_version: '0.3'
kind: pi
id: eternalia.reader.timeline-comparison.pi
status: draft
process: eternalia.reader.timeline-comparison
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://github.com/surumeneco/Eternalia_Novel/blob/ad7b5a355a7582bfdd490182114ff23cce581606/Lifecycle/Works/InProgress/eternalia.public.timeline-comparison-empty/CAT/Confirmed/Process.md
refs: []
base_revision: ad7b5a355a7582bfdd490182114ff23cce581606
semantic_contract: markdown-v2
language: ja
---
# PI: 年表比較の表示観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{全区分,二つ,単一区分,選択なし,公開区分なし,出来事なし,取得失敗} | 必須 |
| 出力.列数 | 送信 | integer | 必須 |
| 出力.行数 | 送信 | integer | 必須 |
| 出力.換算済件数 | 送信 | integer | 必須 |
| 出力.未換算件数 | 送信 | integer | 必須 |
| 出力.選択要求 | 送信 | 真偽 | 必須 |
| 出力.公開区分なし | 送信 | 真偽 | 必須 |
| 出力.出来事なし | 送信 | 真偽 | 必須 |
| 出力.取得失敗 | 送信 | 真偽 | 必須 |
| 出力.配置一致 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| compare | 受付 | 年表比較 |

## 制約
| 式 |
| --- |

列数は実際に表示する比較表の年代区分列数で、選択した区分数や空状態に残す区分詳細リンク数とは区別する。比較可能な共通年がない場合は表の列数・行数とも0。選択公開区分の詳細リンク維持・全件換算不能との区別等は eternalia.public.timeline-comparison-empty の独立契約で検証する。
