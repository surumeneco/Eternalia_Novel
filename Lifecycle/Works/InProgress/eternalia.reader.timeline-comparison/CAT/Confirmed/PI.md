---
cat_version: '0.3'
kind: pi
id: eternalia.reader.timeline-comparison.pi
status: confirmed
process: eternalia.reader.timeline-comparison
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# PI: 年表比較の表示観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{全区分,二つ,単一区分,全個別未選択,公開区分なし,出来事なし,取得失敗,表示基準変更,全件OFF,全件ON,個別変更後全件ON,個別変更後全件OFF,個別全選択後全件OFF,比較列外の表示基準,表示基準選択取消,未配置のみ} | 必須 |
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

具体的観測fixture：基準A R=0、B R=100、C R=-50、D R=300。Aの年-20,96,96、Bの年-4,18、Cの年50、Dの年12。共通内部座標は-20,0,96,118,312。二つはA/Cを選択、単一区分はBを選択する。比較列数は基準列を除く、行数は実データ行のみ、空行数は架空の年を表示しない行（出来事なしでは1行）。公開区分なし/取得失敗では操作チェック値・基準一致は表示上の非該当を偽とする。表示基準変更ではBを検索選択して左端-120,-100,-4,18,212、各列・出来事ID・内部時点対応を維持する。初期の実効全件表示（初期操作チェックON/個別全件ON）、全件OFF→全件ON、全件ONからBだけ解除、全件OFFからBだけ選択を観測する。全個別未選択は全件ONのまま個別A/B/C/Dを順に解除、個別全選択後全件OFFは全件OFFのまま個別A/B/C/Dを順に選択する。比較列外の表示基準はBのみ比較・Cを基準に指定し左端146,168、B列-4,18、対象リンクを維持する。表示基準選択取消は検索欄の空文字・不一致検索・Escまたは取消で直前Bが維持されることを観測する。個別操作による全件操作状態不変を区別する。出来事なしは公開A/Bの2列のみ、基準A。未配置のみは基準A・Bの合法な2公開区分と年欠損Eを持つBのイベント1件。比較データ行0・空行1、出来事なし案内は表示せず、未配置名・正規リンクを確認する。旧相対年数欠損のfixtureは正常なデータにしない。
