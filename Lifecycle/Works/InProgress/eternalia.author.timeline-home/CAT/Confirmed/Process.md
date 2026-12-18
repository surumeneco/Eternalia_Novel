---
kind: process
id: eternalia.author.timeline-home
cat_version: '0.3'
status: confirmed
process: eternalia.author.timeline-home
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.timeline-home.pi", "eternalia.author.timeline-home.tce"]
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# Process: 年表管理の二つの一覧

320 A15、230 §3.2、100 TL-03/04/06、U20。年表管理は年代区分の管理と出来事の管理を区別し、一覧に到達するためだけの中間メニューを要求しない。入口から既定の年代区分一覧に直接到達し、年代区分・出来事の一覧を相互に一操作で切り替え、現在の一覧を識別できる。どちらも同一シリーズの対象のみを表示する。年代区分一覧は名称、区分0年に対応する基準年代区分名と換算年、順序、状態と追加・編集を提供する。出来事一覧は名称、所属区分、区分内年、基準年代区分名と換算年、状態、追加・編集を提供し、区分を絞り込める。選択された区分に追加し、区分未選択・複数候補のときは追加先選択を要求する。基準年は既存の加算規則と永続基準区分の相対年を用いた計算値で編集不可。既存の正規個別編集と作成・取消戻り先、年0/負/未設定、公開と下書きの境界を変更しない。一覧閲覧・切替・絞込は書込みを生じない。

実装方式は既存の二つの正規グリッド経路を保ち、管理入口を年代区分タブの正規URLに案内し、両グリッドに相互のナビゲーションを設ける。これは画面設計上の具体化で、新しい年表ドメイン仕様ではない。実Vue/DOMで有限のfixture断面を観測し、実Nuxtルートと認証済みHTTP/DB回帰を別途検証する。

年代区分一覧、全出来事、区分を指定した出来事一覧で、今見える行の種類と追加先を区別する。一覧の切替で保存処理を起動しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.timeline-home.pi |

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
| 管理一覧移動 | eternalia.author.timeline-home.pi/navigate |
