---
kind: process
id: eternalia.author.grid-publication-status
cat_version: '0.3'
status: confirmed
process: eternalia.author.grid-publication-status
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: 16f769230c212ebd00c4bcd757f196cb31ce9fd6
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.grid-publication-status.pi", "eternalia.author.grid-publication-status.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 管理一覧の公開状態

320 §2・§3（公開状態の表示優先順、管理一覧の共通契約、A02/A05〜15）、100 PB、230の公開状態判定に従う。自身の公開設定と公開版の有無と実効状態を区別する。実効状態は公開版なし、自身非公開、公開開始日時未設定、公開版の所属祖先の公開条件不成立、公開予定、閲覧可能の順で判定する。祖先遮断は親種別・名称、予約はJST開始日時を提示する。公開版の所属が下書きと異なる場合、公開版の所属で判定する。サーバー時刻の取得不能を閲覧可能と扱わない。権威時刻で期限到達時・再取得時に実効状態を再評価する。表示・比較で保存・公開操作を発生させない。既存の管理件数、タグ・品詞検索、作成・編集導線を維持する。

本WorkのPI/TCEは管理一覧の実DOMを固定fixtureで観測する断面であり、任意集合や実HTTPの完全な証明を意味しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.grid-publication-status.pi |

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
| 検証 | eternalia.author.grid-publication-status.pi/operate |
