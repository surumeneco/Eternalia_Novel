---
kind: tce
id: eternalia.author.admin-chapter-preview-read.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-chapter-preview-read
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 67bb3e38624547627435aace0a38300a1a5e60a5
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-chapter-preview-read.pi"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 章プレビューの限定取得・保護

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| preview.read | 章取得 | `入力.断面 == "章取得"` | 1 | `出力.取得範囲と項目の限定 = 真; 出力.作者認可と不正scopeの境界 = 真; 出力.保存済み本文とプレビューの維持 = 真; 出力.公開稿非取得と永続データの維持 = 真` | 230 §5、310、420 A-BE01部分、A-ED06 |
