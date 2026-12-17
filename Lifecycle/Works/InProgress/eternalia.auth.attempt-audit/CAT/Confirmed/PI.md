---
kind: pi
id: eternalia.auth.attempt-audit.pi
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
refs: []
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# PI: 認証要求ごとのHTTP応答

開始は GET /api/auth/discord、完了は GET /api/auth/discord/callback。開始時の未設定と、完了時の未設定を区別する。開始は設定の有無、完了は状態・認可応答・提供元の条件を入力の区分とする。「使用済み」は正常に一度だけ消費した状態を再送し、既存セッションも照合する。

出力は実際の302応答の遷移先と、その応答での作者セッションCookieの発行有無。管理画面とDiscord認可は遷移先を種別で表し、失敗はログイン画面に付く固定理由を表す。標準出力の記録は別の作用であり、HTTP応答から推定しない。

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.auth | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.設定済 | 受信 | 真偽 | 必須 |
| 入力.応答 | 受信 | enum{本人,使用済み,取消,別人,提供元障害,未設定} | 必須 |
| 出力.遷移先 | 送信 | enum{Discord,管理画面,invalid,cancelled,denied,provider,unavailable} | 必須 |
| 出力.発行 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| start | 受付 | 認証開始 |
| callback | 受付 | 認証完了 |

## 操作別存在
| 操作 | 項目 | 存在 |
| --- | --- | --- |
| start | 入力.応答 | 不在 |
| callback | 入力.設定済 | 不在 |

## 制約
| 式 |
| --- |
