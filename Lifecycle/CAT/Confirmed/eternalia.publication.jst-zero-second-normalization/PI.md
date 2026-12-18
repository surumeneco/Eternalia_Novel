---
cat_version: '0.3'
kind: pi
id: eternalia.publication.jst-zero-second-normalization.pi
status: confirmed
process: eternalia.publication.jst-zero-second-normalization
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: []
base_revision: 961d291f493df219ac36cf88108d302d680c51ef
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---

# PI: eternalia.publication.jst-zero-second-normalization.pi

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.publication | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.日時分 | 受信 | integer[0..4223371139] | 必須 |
| 出力.UTCミリ秒 | 送信 | integer[0..253402268340000] | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| normalize | 受付 | 秒ゼロ日時入力 |

## 制約
| 式 |
| --- |

論理入力は有効なJST日時の明示秒00表記であり、実文字列はProcess記載の変換で供給する。出力は実変換器の戻り値を観測し、nullは許容しない。
