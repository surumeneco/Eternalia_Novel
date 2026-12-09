---
kind: pi
id: eternalia.author.grid-publication-status.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.grid-publication-status
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: 16f769230c212ebd00c4bcd757f196cb31ce9fd6
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 管理一覧の公開状態観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{管理公開状態} | 必須 |
| 出力.公開設定分離 | 送信 | 真偽 | 必須 |
| 出力.公開版なし | 送信 | 真偽 | 必須 |
| 出力.自身非公開 | 送信 | 真偽 | 必須 |
| 出力.日時未設定 | 送信 | 真偽 | 必須 |
| 出力.祖先遮断 | 送信 | 真偽 | 必須 |
| 出力.公開予定 | 送信 | 真偽 | 必須 |
| 出力.閲覧可能 | 送信 | 真偽 | 必須 |
| 出力.公開所属 | 送信 | 真偽 | 必須 |
| 出力.書込みなし | 送信 | 真偽 | 必須 |
| 出力.期限再評価 | 送信 | 真偽 | 必須 |
| 出力.時刻未取得 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| operate | 受付 | 検証 |

## 制約
| 式 |
| --- |
