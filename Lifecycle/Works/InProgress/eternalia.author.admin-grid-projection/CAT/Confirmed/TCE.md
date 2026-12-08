---
kind: tce
id: eternalia.author.admin-grid-projection.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-grid-projection
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 614cb388681ae7d87466a765f51fefc196b16df6
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-grid-projection.pi"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 管理一覧の限定取得と保護

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| grid.read | 一覧取得 | `入力.断面 == "一覧取得"` | 1 | `出力.取得範囲と項目の限定 = 真; 出力.作者認可と不正scopeの境界 = 真; 出力.既存12種一覧と所属の維持 = 真; 出力.公開祖先と日時および永続データの維持 = 真` | 230 §5、310、420 A-BE01部分 |
