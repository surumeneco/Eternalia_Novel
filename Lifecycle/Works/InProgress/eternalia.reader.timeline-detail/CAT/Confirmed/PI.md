---
cat_version: '0.3'
kind: pi
id: eternalia.reader.timeline-detail.pi
status: confirmed
process: eternalia.reader.timeline-detail
source_refs:
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: []
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# PI: 年表詳細の公開観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{区分既知,基準不整合,出来事負年,出来事零年,出来事年欠損,誤経路,通信失敗} | 必須 |
| 出力.年表示一致 | 送信 | 真偽 | 必須 |
| 出力.リンク一覧一致 | 送信 | 真偽 | 必須 |
| 出力.内部キーなし | 送信 | 真偽 | 必須 |
| 出力.不可視 | 送信 | 真偽 | 必須 |
| 出力.取得失敗 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| show | 受付 | 詳細表示 |

## 制約
| 式 |
| --- |

基準不整合・通信失敗は情報を非露出にして失敗表示、誤経路は非露出の不存在表示。区分既知は基準以外の区分を対象とし、公開基準の名称・換算年、局所年、正規リンクを独立期待値で照合する。出来事年欠損は未配置表示として観測する。
