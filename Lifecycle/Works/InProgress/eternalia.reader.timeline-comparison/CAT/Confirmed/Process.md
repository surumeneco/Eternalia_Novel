---
cat_version: '0.3'
kind: process
id: eternalia.reader.timeline-comparison
status: confirmed
process: eternalia.reader.timeline-comparison
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.reader.timeline-comparison.pi", "eternalia.reader.timeline-comparison.tce"]
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# Process: 読者の年代区分横並び比較

TL-03/04/05/06（2026-12-11利用者改訂）、320 R19/§4.2.2、400 AC-42〜45。取得済みの同一シリーズの実効公開投影から比較対象・表示基準候補を構成する。年数の基準となる年代区分を既定とし、公開区分がある場合は基準を空白にできない。インクリメンタルサーチ付き選択で別の公開区分を表示基準にできる。比較列の選択に含まれない公開区分も表示基準として選択でき、比較列の変更で表示基準を暗黙変更しない。候補検索の空文字・該当候補なし・取消は確定済みの基準値を空白にしない。変更は読者画面の表示状態だけで、永続基準・公開版・出来事の所属は不変。C=R+E、左端はC−R(表示基準)、各列はC−R(その列)。選択した公開イベントの同一Cを同じ行に配置し、C昇順・既存の区分順・同年内イベント順を維持する。空セルにも局所年を表示。個別チェックの集合が全件または空なら全件を表示し、その他はその集合のみ表示する。独立した全件操作チェックをONにすると全個別チェックON、OFFにすると全個別チェックOFF。個別操作では全件操作チェックの状態を変更しない。全件表示と個別チェックの状態を混同しない。公開区分が存在して選択範囲の出来事が0件なら現在の列と架空年を含まない空行を維持し、対象なしを判別可能にする。公開区分自体がない場合と取得失敗は区別し、非公開区分・出来事・下書きの情報は候補、表、件数、リンクに含めない。区分・出来事は正規詳細リンク。旧「選択なしでは表を非表示」「共通年を表示単位とする」「相対年数欠損を正常な区分として登録」は新要求に反する。出来事の年数欠損と公開基準不整合の異常契約は eternalia.timeline.reference-integrity の契約に従う。欠損Eは許容し、未配置出来事を別欄に維持し、換算可能行がなくても表の列・空行を維持、公開出来事0件とは区別する。本PIは既存の実画面観測に合わせた有限の具体的な比較断面であり、任意の区分集合・年数・操作履歴に対する一般的な形式証明ではない。別の空比較Workとの旧矛盾は解消するが、旧仕様の検証結果を新契約の証拠にしない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.reader.timeline-comparison.pi |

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
| 年表比較 | eternalia.reader.timeline-comparison.pi/compare |
