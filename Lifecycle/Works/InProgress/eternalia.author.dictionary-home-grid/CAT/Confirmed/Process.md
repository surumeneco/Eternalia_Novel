---
cat_version: '0.3'
kind: process
id: eternalia.author.dictionary-home-grid
status: confirmed
process: eternalia.author.dictionary-home-grid
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
refs: ["eternalia.author.dictionary-home-grid.pi", "eternalia.author.dictionary-home-grid.tce"]
base_revision: 79cf78961f7d89bcb7968c8b9b2c352987672883
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 正規辞書管理ホームの言語グリッド

200 §管理、230 §3.2、320 A12（第5回採用済み）に従う。選択済みシリーズの辞書管理ホーム自体を言語グリッドとし、別の言語一覧への中間メニューを設けない。同じシリーズの言語だけを既存の手動順で表示し、使用時期が保存済みなら当該値、未設定なら未設定を示す。言語追加は当該シリーズ、編集は当該言語、単語・文法管理へ到達できる。系列再選択なし、表示だけでは書込みなし。言語の一覧復帰は辞書管理ホーム、既存の個別編集URLは維持する。本WorkはA12の実表示と経路の観測断面であり、E09使用時期の新規入力・保存、公開側の表示、実効公開状態の全要件、手動並べ替えの配置、全画面シェルを別途扱う。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.dictionary-home-grid.pi |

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
| 表示 | eternalia.author.dictionary-home-grid.pi/operate |
