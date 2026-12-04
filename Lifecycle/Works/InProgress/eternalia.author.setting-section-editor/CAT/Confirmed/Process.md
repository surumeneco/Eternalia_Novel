---
cat_version: '0.3'
kind: process
id: eternalia.author.setting-section-editor
status: confirmed
process: eternalia.author.setting-section-editor
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.setting-section-editor.pi", "eternalia.author.setting-section-editor.tce"]
base_revision: 42ab968eb1f77a13cff2b10580ac02e8379b0346
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: カテゴリと設定項目の作成・独立編集

ST-02/03、E06〜08、AC-49/50/67に基づく。カテゴリの新規作成時にも項目名・本文・順序を持つプリセットを入力でき、明示作成時だけ名称と一緒に登録する。プリセットだけを編集した状態も未保存変更であり、離脱取消は保持する。不正構造をJSON直接入力で修正させない。設定新規作成では所属カテゴリ名と、作成時にコピーされる順序付き項目名・本文を表示する。表示は保存済みカテゴリプリセットの確認用であり、作成APIが作成時点のプリセットを一度複製する契約を維持する。空なら明示する。事前表示は子項目の書込みを起こさず、作成要求に独立の項目作成要求を付加しない。既存設定ではその設定自身の項目のみを下書き順で一覧化し、独立した正規項目編集への導線と同じ設定への項目追加導線を提供する。プリセットの後日変更を既存項目へ適用しない。項目新規作成で親設定・項目名・本文を入力/確認し、明示作成の一件の要求に本文を含める。項目編集には親設定への復帰を提供し、本文だけの未保存変更も離脱保護する。項目作成取消時の復帰先は親設定とし、作成/編集/公開の責務を維持する。公開状態・既存APIの制約は変更しない。

本WorkはこのUI受入断面の観測契約であり、任意長配列の全域証明やDB複製処理の新仕様ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.setting-section-editor.pi |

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
| 編集操作 | eternalia.author.setting-section-editor.pi/operate |
