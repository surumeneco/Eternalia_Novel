---
cat_version: '0.3'
kind: process
id: eternalia.timeline.reference-integrity
status: confirmed
process: eternalia.timeline.reference-integrity
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://github.com/surumeneco/Eternalia_Novel/issues/5
refs: ["eternalia.timeline.reference-integrity.pi","eternalia.timeline.reference-integrity.tce"]
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# Process: 年表基準・相対年・公開版の整合性

TL-03/05/06、300 §3、310、400 AC-42〜45/R-08。300 §3・310 §4に定める基準・公開契約。実DB/API観測を対象とする。比較・選択状態はreader.timeline-comparison、空表示はpublic.timeline-comparison-empty、作者の入力保持はauthor.timeline-year-editorの責務とする。

## 意味契約案

- シリーズに有効な年代区分が0件なら基準なし、1件以上なら同一シリーズの有効な基準区分が必ず1件。基準の相対年Rは0。その他の区分は符号付き安全整数Rを必須とし、R=0の別区分も合法。順序・名称・公開日時・R=0だけで基準を推定しない。
- 初回作成と基準識別は同一トランザクション。初回はR=0固定（省略可、非0の指定は拒否）。以後は基準以外の区分を作成し、相対年欠損・小数・入力範囲超過・別シリーズ所属・基準識別の改変要求を拒否。基準区分の改名と並替えは可能。基準Rの変更は禁止。別の有効区分がある間は基準削除を拒否。基準のみの場合も既存の公開・子孫・参照削除条件を満たす場合に限る。最後の区分削除後は次の初回作成で新基準。永続基準の差替え・一括再基準化は対象外。読者表示基準変更は別操作であり保存しない。
- 出来事の年Eは既存の符号付き安全整数入力を維持し、未設定を年0にしない。欠損Eは未配置イベントとして保存・公開できる。数値を持つイベントではC=R+E、任意の区分Bでの年はC−R(B)。入力は安全整数のまま、導出値の加減算・比較は厳密整数とし、JSON/画面には必要な導出値を十進文字列で表現する。入力限界を超えた導出値を丸めたり未設定に落とさない。旧Issue #5の安全整数和超過時未換算を置換する。
- 下書きと公開スナップショットは分離する。公開予定を持つ非基準区分には同一シリーズで公開版を持つ基準が必要。基準自身の公開指定がONかつ公開開始日時が非基準の開始日時以前であることを、公開・再公開・予約変更・非公開化の変更後状態で検査する。シリーズ自身の非公開中も当該区分同士の予約関係を維持する。公開開始等号は許容。非基準の公開・予約がある間は基準の非公開化/後ろ倒しを拒否。基準以外の非公開化と所属出来事の遮断は既存契約を維持。基準名/相対年の下書き変更を読者に漏らさず、明示公開だけで公開版を更新する。
- 公開年表・区分/出来事詳細に必要な基準ID・公開名称・相対年を既存の公開投影から取得する。正常な公開区分0件と、公開区分があるのに基準/相対年が不整合な状態を区別する。後者は内部異常として失敗し、偽の基準や架空年、非公開名称・IDを返さない。誤所属・非公開対象の404は従来どおり。作者管理/編集/資料参照は同一シリーズの下書き基準を使い、他シリーズと公開版を混ぜない。認可済み参照の詳細には基準名称・年を含め、検索は既存の年数検索を維持する。参照閲覧で永続状態を変えない。
- 拒否時に下書き・公開版・公開日時・順序・revisionを部分更新しない。既存のアドバイザリロック内の変更前後検査と原子的保存を再利用する。基準識別は既存Periodizationのdraft/published detailsにサーバー所有の印を保持する。作成時は印をサーバーで設定し、通常編集では保存済み印を保持、異なる印指定を拒否する。公開版も同じ識別を保持する。追加の暦法テーブル、任意参照グラフ、旧データ移行・互換APIは作らない。不整合な旧開発データを無断修復/削除しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.timeline.reference-integrity.pi |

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
| 整合観測 | eternalia.timeline.reference-integrity.pi/observe |
