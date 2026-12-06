---
kind: pi
id: eternalia.author.publication-action-language.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.publication-action-language
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 3d852fa805ae97ea9bb81f5e6c4dacedaa8dd332
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 保存済み下書きの公開操作表示

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.単語 | 受信 | 真偽 | 必須 |
| 入力.公開設定 | 受信 | 真偽 | 必須 |
| 入力.公開版 | 受信 | 真偽 | 必須 |
| 出力.操作語 | 送信 | enum{公開する,公開に反映する,非公開のまま反映する} | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| inspect | 受付 | 公開操作表示 |

## 制約
| 式 |
| --- |
