---
cat_version: '0.3'
kind: process
id: eternalia.author.tag-catalog-scope
status: confirmed
process: eternalia.author.tag-catalog-scope
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.author.tag-catalog-scope.pi", "eternalia.author.tag-catalog-scope.tce"]
base_revision: bf787207e4c8ebc9a0c4dc9104954c94d1087981
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 設定編集のタグ取得・管理所属

CM-12/ST-04/U23の既決要件。設定編集の選択可能なタグは、対象設定が所属するシリーズのマスタに限定する。タグ管理入口はそのシリーズの正規タグ管理を指す。旧未所属タグを設定編集の候補に混入しない。本Workは既存設定編集での所属境界の是正のみ。共通選択部品、未保存保持を伴う管理復帰、旧データ経路廃止は親のtag-picker Workに残す。所属不明の間は候補取得・管理操作を開始しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.tag-catalog-scope.pi |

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
| 所属確定 | eternalia.author.tag-catalog-scope.pi/load |
