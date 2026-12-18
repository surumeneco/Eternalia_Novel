---
cat_version: '0.3'
kind: tce
id: eternalia.public.recent-metadata.tce
status: confirmed
process: eternalia.public.recent-metadata
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
refs: ["eternalia.public.recent-metadata.pi"]
base_revision: 01875eca5b987c4a334ca7381813ec74ca6fafa6
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# TCE: eternalia.public.recent-metadata.tce

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| recent.metadata.read | 公開項目の表示 | `真` | 1 | `出力.API所属名 = 入力.所属名; 出力.API種別 = 入力.種別; 出力.API公開開始 = 入力.公開開始; 出力.API公開版更新 = 入力.公開版更新; 出力.表示所属名 = 入力.所属名; 出力.表示種別 = 入力.種別; 出力.表示公開開始 = 入力.公開開始; 出力.表示公開版更新 = 入力.公開版更新` | 420 A-X02、320 §2.4、100 PB-03/05/06/18 |
