---
kind: process
id: eternalia.author.draft-updated-time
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
refs: ["eternalia.author.draft-updated-time.pi", "eternalia.author.draft-updated-time.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 章の下書き保存時刻と公開版更新時刻の分離

320 A07の確定要件のうち、既存公開版がある章の妥当な保存要求が成功した断面。サーバー保存時刻を新しい下書き更新時刻として記録し、公開版更新時刻は変更しない。公開開始時刻、公開状態、公開本文、競合判定の既存規則を維持する。新規作成・公開操作・移行前の記録なし・DB再読込・画面投影は独立回帰で確認し、このTCEの証明範囲には含めない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.draft-updated-time.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain |
| --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 保存 | eternalia.author.draft-updated-time.pi/save |
