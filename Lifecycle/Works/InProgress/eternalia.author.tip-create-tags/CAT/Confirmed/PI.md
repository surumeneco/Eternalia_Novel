---
cat_version: '0.3'
kind: pi
id: eternalia.author.tip-create-tags.pi
status: confirmed
process: eternalia.author.tip-create-tags
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: []
base_revision: c04a6b701f722cb4843f536a63068548e288de44
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 新規設定の作成操作

入力.条件は、管理復帰成功後の明示作成、候補取得失敗後の作成拒否、またはタグのみを選択して取消を拒否する操作。候補適合は当該シリーズ候補のID・順序と、既選択除外が操作結果に一致すること。入力保持は管理復帰・失敗・取消の前後で名前・概要・既選択ID・作成先が等しいこと。書込み適合は管理操作時の親書込なし、明示作成時のPOSTが一件で名称・概要・タグID順・カテゴリが一致し公開要求がないこと（取消では書込なし）。離脱適合は正常作成後の対象編集遷移、拒否・取消時の元フォーム保持。実際のDOMとリクエストを比較する。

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
