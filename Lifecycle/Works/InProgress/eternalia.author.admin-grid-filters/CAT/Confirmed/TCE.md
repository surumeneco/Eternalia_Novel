---
kind: tce
id: eternalia.author.admin-grid-filters.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-grid-filters
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
base_revision: cfb628dc02e0ce9671d00ccc97003bcffabdae7a
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-grid-filters.pi"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# TCE: 名称と作成日時による一覧絞込

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| filter.reset | 絞込変更 | `入力.操作 == "解除"` | 1 | `出力.対象行 = 真; 出力.先行行 = 真; 出力.旧行 = 真; 出力.範囲エラー = 偽` | CM-14、230 §3.2/5、320 A02–15 |
| filter.name | 絞込変更 | `入力.操作 == "適用" かつ 入力.期間 == "なし" かつ 入力.名称 == "対象"` | 1 | `出力.対象行 = 真; 出力.先行行 = 偽; 出力.旧行 = 偽; 出力.範囲エラー = 偽` | CM-14、230 §3.2/5、320 A02–15 |
| filter.none | 絞込変更 | `入力.操作 == "適用" かつ 入力.期間 == "なし" かつ 入力.名称 == "該当なし"` | 1 | `出力.対象行 = 偽; 出力.先行行 = 偽; 出力.旧行 = 偽; 出力.範囲エラー = 偽` | CM-14、230 §3.2/5、320 A02–15 |
| filter.unbounded | 絞込変更 | `入力.操作 == "適用" かつ 入力.期間 == "なし" かつ (入力.名称 == "なし" または 入力.名称 == "先行")` | 1 | `出力.対象行 = 入力.名称 == "なし" または 入力.名称 == "対象"; 出力.先行行 = 入力.名称 == "なし" または 入力.名称 == "先行"; 出力.旧行 = 入力.名称 == "なし"; 出力.範囲エラー = 偽` | CM-14、230 §3.2/5、320 A02–15 |
| filter.through | 絞込変更 | `入力.操作 == "適用" かつ 入力.期間 == "終了のみ"` | 1 | `出力.対象行 = 入力.名称 == "なし" または 入力.名称 == "対象"; 出力.先行行 = 入力.名称 == "なし" または 入力.名称 == "先行"; 出力.旧行 = 偽; 出力.範囲エラー = 偽` | CM-14、230 §3.2/5、320 A02–15 |
| filter.from | 絞込変更 | `入力.操作 == "適用" かつ 入力.期間 == "開始のみ"` | 1 | `出力.対象行 = 入力.名称 == "なし" または 入力.名称 == "対象"; 出力.先行行 = 偽; 出力.旧行 = 偽; 出力.範囲エラー = 偽` | CM-14、230 §3.2/5、320 A02–15 |
| filter.point | 絞込変更 | `入力.操作 == "適用" かつ 入力.期間 == "同時刻"` | 1 | `出力.対象行 = 入力.名称 == "なし" または 入力.名称 == "対象"; 出力.先行行 = 偽; 出力.旧行 = 偽; 出力.範囲エラー = 偽` | CM-14、230 §3.2/5、320 A02–15 |
| filter.inverted | 絞込変更 | `入力.操作 == "適用" かつ 入力.期間 == "逆転"` | 1 | `出力.対象行 = 入力.名称 == "なし" または 入力.名称 == "対象"; 出力.先行行 = 入力.名称 == "なし" または 入力.名称 == "先行"; 出力.旧行 = 入力.名称 == "なし"; 出力.範囲エラー = 真` | CM-14、230 §3.2/5、320 A02–15 |
