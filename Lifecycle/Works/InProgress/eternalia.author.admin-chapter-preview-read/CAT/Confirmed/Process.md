---
kind: process
id: eternalia.author.admin-chapter-preview-read
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-chapter-preview-read
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: faaca188836962c2c12efeb6c03f5c3f7214cfc4
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-chapter-preview-read.pi","eternalia.author.admin-chapter-preview-read.tce"]
decision_ref: https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
---
# Process: 作者章プレビューの限定取得

230 §5・310・420 A-BE01および既存A-ED06の部分Work。正規シリーズ/章のプレビューは作者認可・有効なseries→volume→part→chapter所属を検証し、対象章の保存済み下書き名称・本文・ページ配列と、正規パンくずに必要な所属シリーズの下書き名称だけを返す（CM-01、U19/U20、200 §6、320 E05）。既存の所属JOINから名称だけを投影し、追加の全件取得・本文/編集情報取得は行わない。公開版、他資料、他系列、編集用詳細を返さない。不存在・論理削除・異種ID・誤所属を同一の空結果とし、匿名/非作者の取得を拒否する。直接アクセスは保存済み下書き、編集中の同一章への遷移は既存ローカル入力を優先、編集中の復帰・改訂競合保護・読取専用・失敗時再取得を保持。有効な作者・章ではホーム→管理ホーム→シリーズ一覧→実所属シリーズ→ストーリー→章一覧→対象章編集→下書きプレビューの正規パンくずとh1・文書title、明示的な編集復帰を表示する。未保存タイトルは同一章の編集引継ぎに一致するときのみ表示。認可済みの取得中・取得不能・対象不在でもプレビューのページ主題を維持する。未確定対象の名称・対象別リンク・本文を表示しない。未認可は既存のログイン画面への誘導を維持し、プレビュー内部で未認可となる場合も作者用パンくずリンクを出さない。取得失敗は既存再試行操作で復帰する。APIパス・必要名称のSQL列投影は既決方向に対する実装判断。DB schema/書込/読者API/編集経路は不変。PIは実HTTP/ブラウザ試験断面であり製品Interface/Capability完全証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.admin-chapter-preview-read.pi |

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
| 章取得 | eternalia.author.admin-chapter-preview-read.pi/observe |
