---
kind: tce
id: eternalia.author.draft-updated-time.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.draft-updated-time
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
base_revision: df333c72c1c91824e4e50c8ae15854a0d328283b
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.draft-updated-time.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 章の下書き保存時刻と公開版更新時刻

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| save | 保存 | `入力.保存時刻 >= 0` | 1 | `出力.下書き更新日時 = 入力.保存時刻; 出力.公開版更新日時 = 入力.既存公開版更新時刻` | 320 A07 |
