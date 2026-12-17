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
base_revision: 945e18eebda6966b2eafd229834298183f8a3532
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.auth.attempt-audit.pi", "eternalia.auth.attempt-audit.tce"]
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 認証試行の最小運用記録

100 AU-05、230 §5、310の認証契約に基づく。既存OAuth認証成功/失敗、拒否・取消・未設定・提供元障害を記録し、失敗した開始要求も記録する。正常な開始は認証完了と扱わない。認証結果・固定理由・段階・時刻・サーバー所有要求IDを相関できる最小ログとし、コード、状態、セッション、提供元応答、個人IDなど秘密値を記録しない。既存の認証・Cookie・redirect・権限・PKCEを変更しない。100 AU-05の利用者明示に従い、最小運用記録は標準出力の構造化ログとする。認証監査ログの永続保管、履歴閲覧、保持期間設定、専用保存・収集基盤は対象外。認証開始とコールバックの各要求に対する応答と、同じ要求から標準出力へ出た記録を照合する。通常の開始では試行の成否を記録しない。

対象は認証結果を通知して記録する処理。OAuthの状態・セッション管理、Discordとの通信は既存の認証処理が担う。ログの時刻と要求IDはサーバーで確定し、呼出元のヘッダーや応答本文から供給しない。下記の作用値は実際の記録から段階・成否・理由を読み取ったもの。検査時は時刻・要求IDとの対応、出力先、項目集合、秘密値の非露出も要求ごとに確認する。試験用の外部応答で実Discordの受入は代替しない。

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
| 作用.認証記録 | 標準出力 | 文字列 |

## 起点
| ID | 由来 |
| --- | --- |
| 認証開始 | eternalia.auth.attempt-audit.pi/start |
| 認証完了 | eternalia.auth.attempt-audit.pi/callback |
