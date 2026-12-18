---
kind: tce
id: eternalia.author.grid-publication-status.tce
cat_version: '0.3'
status: confirmed
process: eternalia.author.grid-publication-status
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: 16f769230c212ebd00c4bcd757f196cb31ce9fd6
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.grid-publication-status.pi"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# TCE: 管理一覧の公開状態観測

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| status | 検証 | `入力.条件 == "管理公開状態"` | 1 | `出力.公開設定分離 = 真; 出力.公開版なし = 真; 出力.自身非公開 = 真; 出力.日時未設定 = 真; 出力.祖先遮断 = 真; 出力.公開予定 = 真; 出力.閲覧可能 = 真; 出力.公開所属 = 真; 出力.書込みなし = 真; 出力.期限再評価 = 真; 出力.時刻未取得 = 真` | 320 公開状態表示契約、A02/A05〜15、A-GR06 |
