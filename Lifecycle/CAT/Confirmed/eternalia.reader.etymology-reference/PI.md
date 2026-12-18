---
cat_version: '0.3'
kind: pi
id: eternalia.reader.etymology-reference.pi
status: confirmed
process: eternalia.reader.etymology-reference
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: []
base_revision: 445027ad22501df5125abd47f93e42ed01ee308d
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 公開語義の参照語源

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.参照状態 | 受信 | enum{公開,自身非公開,祖先非公開,予約待ち,未公開,不存在} | 必須 |
| 入力.公開元表記 | 受信 | enum{al} | 必須 |
| 入力.参照先公開綴り | 受信 | enum{era} | 必須 |
| 入力.語源上の意味 | 受信 | enum{空} | 必須 |
| 出力.表示綴り | 送信 | string | 必須 |
| 出力.語源上の意味 | 送信 | string | 必須 |
| 出力.同一参照語ID | 送信 | 真偽 | 必須 |
| 出力.語源ID保持 | 送信 | 真偽 | 必須 |
| 出力.参照先取得可 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| read | 受付 | 語源表示 |

## 制約
| 式 |
| --- |
