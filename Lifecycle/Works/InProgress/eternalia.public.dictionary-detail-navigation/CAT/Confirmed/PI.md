---
kind: pi
id: eternalia.public.dictionary-detail-navigation.pi
cat_version: '0.3'
status: confirmed
process: eternalia.public.dictionary-detail-navigation
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: 486b779f8fee8ef767abf00cbcd628d66329fee8
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 詳細相互導線の観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{文法言語往復} | 必須 |
| 出力.単語一覧導線 | 送信 | 真偽 | 必須 |
| 出力.文法復帰導線 | 送信 | 真偽 | 必須 |
| 出力.言語文脈本文保持 | 送信 | 真偽 | 必須 |
| 出力.公開境界保持 | 送信 | 真偽 | 必須 |
| 出力.章目次維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 辞書詳細観測 |

## 制約
| 式 |
| --- |

実公開言語、公開文法、下書き文法、別言語の文法、公開章を用意し日本語320px/英語1280pxで直接URL、正規往復・名称/本文・非公開祖先と不存在、章目次維持を観測する。
