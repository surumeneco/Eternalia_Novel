---
cat_version: '0.3'
kind: process
id: eternalia.author.tip-create-relations
status: confirmed
process: eternalia.author.tip-create-relations
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.tip-create-relations.pi", "eternalia.author.tip-create-relations.tce"]
base_revision: ae2a309848a4a080f8368f4fd9106e622b89c3e7
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 新規設定の関連設定選択・作成

ST-05、E07、AC-67に基づき、作成先カテゴリの所属シリーズの設定を候補にし、候補と選択済み設定に所属カテゴリを併記する。同一シリーズ内の関連先を追加・並べ替え・解除して、選択順のID列を未保存バッファに保持する。既選択先を候補から除外し、既存設定編集中は自己を除外する。関連は方向付きで逆方向を登録しない。関連選択だけで親設定を作成・公開しない。明示作成時に関連先ID列を名称・概要・タグIDと同じPOSTに含め、作成先、既存プリセット、公開初期状態は変更しない。拒否時は元入力・選択順を保持する。関連選択のみでも離脱確認対象であり、取消時に保持する。既存設定編集と同じ選択部品を再利用する。関連件数の既存API制約30を維持する。

本契約は新規設定の実ブラウザ操作とリクエストの受入観測断面。任意長構造値の全域証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.tip-create-relations.pi |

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
| 作成操作 | eternalia.author.tip-create-relations.pi/operate |
