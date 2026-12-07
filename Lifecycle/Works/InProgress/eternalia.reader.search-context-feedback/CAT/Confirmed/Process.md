---
kind: process
id: eternalia.reader.search-context-feedback
cat_version: '0.3'
status: confirmed
process: eternalia.reader.search-context-feedback
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 7d375f5097ed12d77eee54c317a6639e7511a1e3
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.reader.search-context-feedback.pi", "eternalia.reader.search-context-feedback.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 公開検索のシリーズ文脈と状態表示

230 §3の正規検索、320 R22/§2/5、U09、A-CW02/04、A-RD06、PB-10。シリーズ未選択の場合のみ選択操作を提供し、選択後・シリーズ内からの検索では当該シリーズに固定する。検索対象のタイトルは公開情報に限る。検索語・資料種別・並び順の既存機能を保持する。条件のある0件は一致なしを示し、条件解除で検索語と種別・順序を既定に戻すがシリーズは変更しない。条件なしの初期空、未選択、取得失敗、取得不能なシリーズを区別し、非公開と不存在を区別しない。通信失敗に公開設定の確認を求めず、検索語・種別・順序を保持した再試行が可能で、失敗中は旧結果を表示しない。API・DB・公開判定・検索対象・検索順序の意味は変更しない。下記は使い捨てDBと実ブラウザで操作・表示・公開境界を観測する限定断面であり、全状態の一般証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.reader.search-context-feedback.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain |
| --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 公開検索確認 | eternalia.reader.search-context-feedback.pi/search |
