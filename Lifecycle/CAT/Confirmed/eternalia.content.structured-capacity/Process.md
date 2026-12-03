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

420 A-BE04 / 400 R-08：有効な型別最大入力は汎用詳細文字列上限によって拒否されない。既存の文字120件（後続最大120件）、品詞50件、意味30件（語源各12件）、プリセット30件の実装上限と各要素の現行入力制約を維持する。上限の最終決定ではなく、現行制約同士の矛盾の解消である。受理した下書きの構造化データは欠損・切捨てなく保持し、既存公開版は編集では変更しない。
本cutは型別に最大件数・最大テキスト長を満たした正当な新規作成と既存項目編集（所属・参照・改訂・他入力は有効）。各カテゴリは別々の作成/編集試行で実データを検査する。最大超過、参照不正、汎用詳細上限維持は別の回帰、HTTP/DB境界は後続検証。数値上限の変更なし。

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
