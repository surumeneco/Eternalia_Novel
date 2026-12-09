---
cat_version: '0.3'
kind: process
id: eternalia.author.tip-create-tags
status: confirmed
process: eternalia.author.tip-create-tags
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.tip-create-tags.pi", "eternalia.author.tip-create-tags.tce"]
base_revision: c04a6b701f722cb4843f536a63068548e288de44
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 新規設定のタグ選択・管理復帰・作成

ST-01/04、CM-12、E07、AC-48に基づく新規設定の作成操作。作成先カテゴリから所属シリーズを確定し、同一シリーズのタグだけを候補とする。設定名・概要・既選択タグID列・作成先は未保存バッファとして保持し、正規タグ管理の終了時はタグ候補だけを再取得する。成功時の候補は最新、失敗時は直前の候補を保持し失敗を明示する。タグ管理の操作では設定を作成・公開しない。明示作成時に設定名・概要・タグIDを同一の新規作成要求に含め、カテゴリ・公開初期状態・既存プリセット適用を変更しない。作成拒否時は未保存入力を保持する。タグ選択だけでも離脱確認が必要で、取消時は入力を保持する。旧未所属データ・既存設定編集・プリセット自体の編集は別Work。

本契約は新規設定の実操作の観測断面。宣言出力は実DOM・要求の比較結果であり製品APIの真偽値出力を要求しない。全構造値の関係証明は親Draftを置換しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.tip-create-tags.pi |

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
| 作成操作 | eternalia.author.tip-create-tags.pi/operate |
