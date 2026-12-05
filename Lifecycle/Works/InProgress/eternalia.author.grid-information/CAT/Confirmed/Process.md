---
kind: process
id: eternalia.author.grid-information
cat_version: '0.3'
status: confirmed
process: eternalia.author.grid-information
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: f62558b2b8d46f1031d0655c4bb61c7cef725492
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.grid-information.pi", "eternalia.author.grid-information.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 設定・辞書管理一覧の情報

320 A09/A10/A13、230 §3.2、100 ST-04/CM-12/LG-05/LG-07/PB-19。カテゴリ一覧の管理件数は削除されていない下書き所属の設定数、公開件数は明示公開時の所属と実効公開条件を満たす設定数と区別する。サーバー時刻を受け取れない場合は公開件数を未取得と表示する。設定一覧では当該シリーズのタグマスタIDから名称を解決し、名称・カテゴリ・タグを検索する。未取得・未登録は空のタグと混同せず、別シリーズのタグ名を解決しない。単語一覧は各意味の所属言語品詞名と短い意味を作者指定順で表示し、言語ごとの文字順基準スペル昇順を維持する。綴りまたは意味を検索し、品詞で絞込む際は意味と品詞が同一意味要素で一致すること。綴り一致は指定品詞の意味が一つでもあればよい。全言語時の同名品詞は言語別の選択を保持する。親filter・追加/編集先・公開/下書き分離を維持し、表示/検索だけで書込まない。

本Workは指定fixtureで実DOM/検索/タグ取得を観測する有限断面であり、任意データ集合の証明や実DB境界の代替ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.grid-information.pi |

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
| 検証 | eternalia.author.grid-information.pi/operate |
