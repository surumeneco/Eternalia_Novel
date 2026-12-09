---
kind: tce
id: eternalia.author.admin-publication-order-read.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-publication-order-read
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 35ea2d891909242c9e5d7c1f068f31b23a36bf8a
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-publication-order-read.pi"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 公開管理と並べ替えの限定取得・保護

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| management.read | 管理取得 | `入力.断面 == "管理取得"` | 1 | `出力.取得範囲と項目の限定 = 真; 出力.作者認可と不正scopeの境界 = 真; 出力.公開管理と10種並べ替えの維持 = 真; 出力.公開祖先と改訂および永続データの維持 = 真` | 230 §5、310、420 A-BE01部分 |
