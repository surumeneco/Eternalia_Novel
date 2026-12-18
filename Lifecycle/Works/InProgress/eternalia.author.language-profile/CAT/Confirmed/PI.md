---
cat_version: '0.3'
kind: pi
id: eternalia.author.language-profile.pi
status: confirmed
process: eternalia.author.language-profile
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
refs: []
base_revision: f77c028a70a569d76a308f6ad3a2562c80066acc
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 言語プロフィールの操作と表示の観測

既存の認証済み言語フォーム、異なる言語に属する文法、公開前後の言語を含むfixtureで実際の操作結果を観測する。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{言語プロフィール} | 必須 |
| 出力.作成入力保存 | 送信 | 真偽 | 必須 |
| 出力.編集入力保存 | 送信 | 真偽 | 必須 |
| 出力.取消保護 | 送信 | 真偽 | 必須 |
| 出力.公開投影 | 送信 | 真偽 | 必須 |
| 出力.読者表示 | 送信 | 真偽 | 必須 |
| 出力.文法一覧 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| operate | 受付 | 検証 |

## 制約
| 式 |
| --- |
