---
kind: pi
id: eternalia.author.word-class-guidance.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.word-class-guidance
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: 497e328a1aa4df28615f881059c70af6312483a6
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 品詞案内と制約の観測断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{品詞未登録と登録済み} | 必須 |
| 出力.案内一箇所 | 送信 | 真偽 | 必須 |
| 出力.管理導線 | 送信 | 真偽 | 必須 |
| 出力.必須制約維持 | 送信 | 真偽 | 必須 |
| 出力.未保存保護 | 送信 | 真偽 | 必須 |
| 出力.登録済み選択維持 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 品詞案内観測 |

## 制約
| 式 |
| --- |

品詞未登録言語の空の意味配列の編集、意味3件を未保存追加、正規作成、他の登録済み言語の意味保存を日本語/英語で確認。320px/1280pxで意味行数と無効選択、案内の回数・対象リンク、取消時の入力保持、明示確認後の同一言語編集、公開版/元保存値非変更を観測する。
