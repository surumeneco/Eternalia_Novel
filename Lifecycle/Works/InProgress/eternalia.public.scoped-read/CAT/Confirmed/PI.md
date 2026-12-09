---
kind: pi
id: eternalia.public.scoped-read.pi
cat_version: '0.3'
status: confirmed
process: eternalia.public.scoped-read
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01e5PvThGlVGx/view
base_revision: f7b1e974eb7e448e3d6c55a7775278414ead2f2a
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: 公開読取の観測断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{公開五経路} | 必須 |
| 出力.公開応答一致 | 送信 | 真偽 | 必須 |
| 出力.実効公開境界 | 送信 | 真偽 | 必須 |
| 出力.公開参照一致 | 送信 | 真偽 | 必須 |
| 出力.個別取得範囲 | 送信 | 真偽 | 必須 |
| 出力.祖先取得範囲 | 送信 | 真偽 | 必須 |
| 出力.シリーズ取得範囲 | 送信 | 真偽 | 必須 |
| 出力.新着取得範囲 | 送信 | 真偽 | 必須 |
| 出力.ツリー取得範囲 | 送信 | 真偽 | 必須 |
| 出力.下書き列取得数 | 送信 | 整数 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 公開読取 |

## 制約
| 式 |
| --- |

実HTTP応答と既存公開投影、独立fixtureの公開・非公開・予約・公開版所属・関連・語源期待値を比較する。取得範囲は実NestJSアプリのPostgreSQLドライバが実際に受け取った結果行のID集合、下書き列の件数・転送量を観測する。SQLやHTTPを置換せず実行を透過観測する。DB内容は使い捨てfixtureのみ。
