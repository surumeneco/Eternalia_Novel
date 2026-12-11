---
cat_version: '0.3'
kind: pi
id: eternalia.reader.timeline-comparison.pi
status: draft
process: eternalia.reader.timeline-comparison
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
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
| 入力.条件 | 受信 | enum{全区分,二つ,単一区分,全個別未選択,公開区分なし,出来事なし,取得失敗,表示基準変更,全件OFF,全件ON,個別変更後全件ON,個別変更後全件OFF} | 必須 |
| 出力.列数 | 送信 | integer | 必須 |
| 出力.行数 | 送信 | integer | 必須 |
| 出力.換算済件数 | 送信 | integer | 必須 |
| 出力.未換算件数 | 送信 | integer | 必須 |
| 出力.空行数 | 送信 | integer | 必須 |
| 出力.全件操作ON | 送信 | 真偽 | 必須 |
| 出力.個別ON件数 | 送信 | integer | 必須 |
| 出力.表示基準一致 | 送信 | 真偽 | 必須 |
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

具体的観測fixture：基準A R=0、B R=100、C R=-50、D R=300。Aの年-20,96,96、Bの年-4,18、Cの年50、Dの年12。共通内部座標は-20,0,96,118,312。比較列数は基準列を除く、行数は実データ行のみ、空行数は架空の年を表示しない行（出来事なしでは1行を実装候補とする）。公開区分なし/取得失敗では操作チェック値・基準一致は表示上の非該当を偽とする。表示基準変更ではBを検索選択して左端-120,-100,-4,18,212、各列・出来事ID・内部時点対応を維持する。初期全件操作ON、全件OFF→全件ON、全件ONからBだけ解除、全件OFFからBだけ選択を観測する。個別操作による全件操作状態不変を区別する。出来事なしは公開A/Bの2列のみ、基準A。旧未換算fixtureは正常な相対年数欠損の代替にせず、出来事の欠損契約を別途確定する。
