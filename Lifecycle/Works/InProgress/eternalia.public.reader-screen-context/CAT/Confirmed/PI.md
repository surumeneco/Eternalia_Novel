---
kind: pi
id: eternalia.public.reader-screen-context.pi
cat_version: '0.3'
status: confirmed
process: eternalia.public.reader-screen-context
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: 5bf820001df22824a243f5d9e645f9df8ca09a42
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 読者画面取得の検証断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{正規読者画面} | 必須 |
| 出力.画面取得件数 | 送信 | 整数 | 必須 |
| 出力.対象文書とメタデータ | 送信 | 真偽 | 必須 |
| 出力.実SQL取得範囲 | 送信 | 真偽 | 必須 |
| 出力.公開境界 | 送信 | 真偽 | 必須 |
| 出力.画面内容維持 | 送信 | 真偽 | 必須 |
| 出力.全件取得除去 | 送信 | 真偽 | 必須 |
| 出力.年表公開概要 | 送信 | 真偽 | 必須 |
| 出力.年表短文表示 | 送信 | 真偽 | 必須 |
| 出力.年表比較維持 | 送信 | 真偽 | 必須 |
| 出力.年表公開境界 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 読者画面取得 |

## 制約
| 式 |
| --- |

実際の公開12種・一覧/詳細17画面を含む隔離fixtureの要求、DBドライバ結果、ブラウザ描画・再取得を観測する。既存公開個別/ツリー応答を内容比較に使うが、取得ID・文書/メタデータ区分は独立に列挙する。
