---
kind: tce
id: eternalia.auth.attempt-audit.tce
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
refs: ["eternalia.auth.attempt-audit.pi"]
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: 認証要求の応答と運用記録

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| start | 認証開始 | `入力.設定済` | 1 | `出力.遷移先 = "Discord"; 出力.発行 = 偽` | AU-05、230 §5、R-12 |
| unconfigured | 認証開始 | `not 入力.設定済` | 1 | `出力.遷移先 = "unavailable"; 出力.発行 = 偽; 作用.認証記録 = "start/failure/unavailable"` | AU-05、230 §5、R-12 |
| author | 認証完了 | `入力.応答 == "本人"` | 1 | `出力.遷移先 = "管理画面"; 出力.発行 = 真; 作用.認証記録 = "callback/success/success"` | AU-05、230 §5、R-12 |
| replay | 認証完了 | `入力.応答 == "使用済み"` | 1 | `出力.遷移先 = "invalid"; 出力.発行 = 偽; 作用.認証記録 = "callback/failure/invalid"` | AU-05、230 §5、R-12 |
| cancel | 認証完了 | `入力.応答 == "取消"` | 1 | `出力.遷移先 = "cancelled"; 出力.発行 = 偽; 作用.認証記録 = "callback/failure/cancelled"` | AU-05、230 §5、R-12 |
| deny | 認証完了 | `入力.応答 == "別人"` | 1 | `出力.遷移先 = "denied"; 出力.発行 = 偽; 作用.認証記録 = "callback/failure/denied"` | AU-05、230 §5、R-12 |
| provider | 認証完了 | `入力.応答 == "提供元障害"` | 1 | `出力.遷移先 = "provider"; 出力.発行 = 偽; 作用.認証記録 = "callback/failure/provider"` | AU-05、230 §5、R-12 |
| unavailable | 認証完了 | `入力.応答 == "未設定"` | 1 | `出力.遷移先 = "unavailable"; 出力.発行 = 偽; 作用.認証記録 = "callback/failure/unavailable"` | AU-05、230 §5、R-12 |
