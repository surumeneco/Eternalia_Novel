---
cat_version: '0.3'
kind: process
id: eternalia.content.structured-capacity
status: confirmed
process: eternalia.content.structured-capacity
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.content.structured-capacity.pi", "eternalia.content.structured-capacity.tce"]
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---

# Process: 構造化詳細データの登録容量

400 R-08、420 A-BE04。文字と後続関係、品詞、語義と語源、設定項目プリセットの各配列について、所属・参照が正しい入力を作成・編集する。下書きから各要素の内容と順序を欠落なく読み戻せる。編集しても公開版を保持する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.content.structured-capacity.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain | Available on |
| --- | --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 最大入力登録 | eternalia.content.structured-capacity.pi/save |
