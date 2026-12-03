---
cat_version: '0.3'
kind: process
id: eternalia.content.http-capacity
status: confirmed
process: eternalia.content.http-capacity
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.content.http-capacity.pi", "eternalia.content.http-capacity.tce"]
base_revision: 3bcf068230c35021db70e9a8bb7966184f8c33cb
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# Process: 章本文の HTTP 保存容量

420 A-BE05 / 400 R-08：現行で許される最大章本文100,000 UTF-16単位（ページ区切りを含む）は、正当なページ配列と互換の連結本文を含むJSON HTTPリクエストでも保存できる。認証済み作者の合法な改訂に限定し、保存後の下書き本文・ページ配列は完全一致、公開済み稿・公開状態は変更しない。本cutは実際のNuxtプロキシを通る最大CJK章編集。直接Nest、JSONエスケープ、構造化入力最大値、上限超過拒否は同じHTTP境界の回帰で別検証。既存の意味上限や認証・診断を変更しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.content.http-capacity.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain | Available on |
| --- | --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 最大本文保存 | eternalia.content.http-capacity.pi/save |
