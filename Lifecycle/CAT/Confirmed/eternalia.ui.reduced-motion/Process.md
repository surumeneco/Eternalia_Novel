---
cat_version: '0.3'
kind: process
id: eternalia.ui.reduced-motion
status: confirmed
process: eternalia.ui.reduced-motion
source_refs:
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.ui.reduced-motion.pi", "eternalia.ui.reduced-motion.tce"]
base_revision: d60610947caa9368bf14eeda74483dd04bbc9f6f
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# Process: eternalia.ui.reduced-motion

420 A-DS12: 利用環境の動き軽減設定が有効な場合、文書内のアンカー移動や標準スクロール操作に非必須のスムーズスクロールを適用しない。設定が無効な場合は既存のスクロール動作を維持する。設定の変更後にもブラウザーの設定に追従する。対象は共通CSSの文書ルートのスクロール方式。スクロール先・リンク先・フォーカス・読み込み状態の意味は変更しない。スケルトンの既存の軽減は維持。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.reduced-motion.pi |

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
| スクロール方式確認 | eternalia.ui.reduced-motion.pi/reduced-motion |

動き軽減が有効な環境において、実ブラウザーの共通CSS適用後のscroll-behaviorを観測する。即時はauto、滑らかはsmoothに対応。実際の共通CSSを変更なしで読み込む独立したブラウザーfixtureで検証し、アプリの統合回帰は別途実施する。
