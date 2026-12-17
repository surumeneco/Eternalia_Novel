---
kind: process
id: eternalia.public.timeline-comparison-empty
cat_version: '0.3'
status: confirmed
process: eternalia.public.timeline-comparison-empty
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.timeline-comparison-empty.pi","eternalia.public.timeline-comparison-empty.tce"]
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# Process: 比較対象年のない公開年表の状態表示

320 R19/§4.2.2、400 AC-42/R-04/R-10/R-13、A-DS11/A-RD12、TL-03/04（2026-12-11改訂）。本Workは公開年表の正常な空状態、取得失敗、公開区分・公開出来事の遮断を実HTTP/DB/Chromiumで検証する責務。公開区分が存在し選択範囲に出来事が0件の場合、比較表の基準年代区分列・選択区分の正規詳細リンク付き列・架空の年を生成しない空行を維持し、対象なしを明示する。全個別チェックOFFは全件表示であり、選択要求の案内で比較表を消さない。全公開区分が空なら全列と空行を維持する。全個別チェックONでも同じ出来事・列。公開区分がそもそもない場合は基準候補なしとして通常の公開区分なしを表示。取得失敗は正常な空状態と区別する。公開祖先・下書き・公開開始日時境界を維持し、非公開区分／出来事の名称、年、候補、列、件数、詳細リンクを露出させない。年0は欠損でない。年代区分自体の換算不能を正常登録状態として作る旧試験を廃止し、出来事年数欠損・公開基準不整合は eternalia.timeline.reference-integrity の契約に従う。年欠損Eでは、未配置のみの状態で比較列・空行・未配置情報と詳細リンクを維持し、出来事0件とは区別する。基準不整合は取得失敗（正常な空状態でない）。実HTTP観測であり任意データの一般証明ではない。表示基準変更・個別チェックの一般操作は reader.timeline-comparison と分担する。

公開済みの年代区分の有無、選択した列にある出来事の有無と年の有無を区別する。全チェックを解除したときは全列を比較し、通信失敗では空結果と異なる再試行操作を示す。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.public.timeline-comparison-empty.pi |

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
| 年表表示 | eternalia.public.timeline-comparison-empty.pi/compare |
