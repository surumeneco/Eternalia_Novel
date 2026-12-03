---
cat_version: '0.3'
kind: process
id: eternalia.ui.action-controls
status: confirmed
process: eternalia.ui.action-controls
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.ui.action-controls.pi", "eternalia.ui.action-controls.tce"]
base_revision: d60610947caa9368bf14eeda74483dd04bbc9f6f
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: eternalia.ui.action-controls

100 UX-02/06、220 §1.1、420 A-DS03/04・A-LC06、320 Button/IconButton、400 R-04/05に基づく共通操作部品。通常の操作群（選択・更新・確定・取消・削除など）における同種のボタンは、ラベル長と機能上の理由を除き共通の寸法・内部配置・余白を使う。主要操作は副次操作と視覚的に区別し、破壊操作は削除等の具体的な名称とBootstrap Iconsによって色に依存せず識別できる。hover/active/focus/disabledで寸法が移動しない。ネイティブbutton、リンク、既存のハンドラ、保存・削除・認可、確認処理の意味と状態は維持する。文字だけの上下矢印操作はBootstrap Iconsと既存の対象付き名前を使う。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.action-controls.pi |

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
| 操作群表示確認 | eternalia.ui.action-controls.pi/action-surface |

独立検証対象はマスタ管理の保存・再読込・削除・追加。製品テンプレートから実際のbutton class属性・装飾アイコンを取得し、同じ共通CSSを読み込むブラウザーfixtureで同形性（高さ・padding・border・radius）、主副の視覚差、破壊操作のBIと具体ラベル、hover/focus/disabledで寸法不変を観測する。最低44 CSS pxの操作面は既存R-05/10に沿う今回の実装選択。製品の画面統合と操作・認可・保存・取消の回帰は独立した実Nuxtブラウザー試験で検証する。主要操作の色は現行ブランドの青系をロール化する。
