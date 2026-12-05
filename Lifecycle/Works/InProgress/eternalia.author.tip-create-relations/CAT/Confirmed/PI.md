---
cat_version: '0.3'
kind: pi
id: eternalia.author.tip-create-relations.pi
status: confirmed
process: eternalia.author.tip-create-relations
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: ae2a309848a4a080f8368f4fd9106e622b89c3e7
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 新規設定の関連先選択と作成

入力.条件は、関連設定を選択して順序変更・解除し作成する操作、同じ操作の作成拒否、関連先だけを選択して取消を拒否する操作。候補適合は実DOMの候補ID・カテゴリ名とfixtureの所属・既選択除外の一致。入力保持は名称・概要・タグ・関連選択順の実値比較。書込み適合は選択操作時の親書込なし、明示作成時の一件のPOSTのカテゴリ、名称、概要、タグID、関連ID列一致と公開要求なし、取消時の書込なし。離脱適合は成功後の対象編集への遷移、拒否・取消時の元フォーム保持。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{作成,作成拒否,取消} | 必須 |
| 出力.候補適合 | 送信 | 真偽 | 必須 |
| 出力.入力保持 | 送信 | 真偽 | 必須 |
| 出力.書込み適合 | 送信 | 真偽 | 必須 |
| 出力.離脱適合 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| operate | 受付 | 作成操作 |

## 制約
| 式 |
| --- |
