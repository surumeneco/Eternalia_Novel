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
base_revision: cfb628dc02e0ce9671d00ccc97003bcffabdae7a
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# PI: 認証試行の監査断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.auth | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{認証七試行} | 必須 |
| 出力.認証動作維持 | 送信 | 真偽 | 必須 |
| 出力.記録件数 | 送信 | 整数 | 必須 |
| 出力.相関と最小記録 | 送信 | 真偽 | 必須 |
| 出力.秘密値非記録 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 認証試行 |

## 制約
| 式 |
| --- |

成功、再利用拒否、取消、作者不一致、提供元障害、未設定開始、未設定完了の7実HTTP試行。実DBと実NestJS起動を用い、外部Discord応答のみfixture。実ログの件数、各HTTPのサーバーID、時刻、固定結果、許容項目、秘密値非記録を比較する。
