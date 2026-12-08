---
kind: tce
id: eternalia.author.admin-editor-entry.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-editor-entry
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 4edf61ae98ddc334df3eee23c6754d0ad4fc2df2
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-editor-entry.pi"]
decision_ref: https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
---
# TCE: 編集入口の限定取得

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| editor.entry | 編集入口確認 | `入力.断面 == "編集入口"` | 1 | `出力.正規HTTP = 200; 出力.正規応答 = "admitted"; 出力.異系列応答 = "denied"; 出力.異種応答 = "denied"; 出力.不存在応答 = "denied"; 出力.削除応答 = "denied"; 出力.匿名HTTP = 401; 出力.非作者HTTP = 401; 出力.キャッシュ制御 = "no-store"; 出力.正規種別数 = 12; 出力.SSR非対象本文 = 偽` | 200 正規経路・310・230 §5・A-BE01 |
