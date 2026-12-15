---
kind: process
id: eternalia.auth.attempt-audit
cat_version: '0.3'
status: confirmed
process: eternalia.auth.attempt-audit
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
base_revision: cfb628dc02e0ce9671d00ccc97003bcffabdae7a
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.auth.attempt-audit.pi", "eternalia.auth.attempt-audit.tce"]
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 認証試行の最小運用記録

100 AU-05、230 §5、310の認証契約に基づく。既存OAuth認証成功/失敗、拒否・取消・未設定・提供元障害を記録し、失敗した開始要求も記録する。正常な開始は認証完了と扱わない。認証結果・固定理由・段階・時刻・サーバー所有要求IDを相関できる最小ログとし、コード、状態、セッション、提供元応答、個人IDなど秘密値を記録しない。既存の認証・Cookie・redirect・権限・PKCEを変更しない。100 AU-05の利用者明示に従い、最小運用記録は標準出力の構造化ログとする。認証監査ログの永続保管、履歴閲覧、保持期間設定、専用保存・収集基盤は対象外。以下のPI/TCEは実HTTP、PostgreSQL、運用ログの限定fixture観測断面であり全入力領域や製品PI全体の形式証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.auth.attempt-audit.pi |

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
| 認証試行 | eternalia.auth.attempt-audit.pi/observe |
