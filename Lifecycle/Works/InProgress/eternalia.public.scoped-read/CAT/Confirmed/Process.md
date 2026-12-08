---
kind: process
id: eternalia.public.scoped-read
cat_version: '0.3'
status: confirmed
process: eternalia.public.scoped-read
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01e5PvThGlVGx/view
base_revision: f7b1e974eb7e448e3d6c55a7775278414ead2f2a
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.scoped-read.pi", "eternalia.public.scoped-read.tce"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: 公開読取の実効公開・必要取得範囲

230 §5、310 §5.1、100 PB-02/03/05/06/10–19、ST-05、LG-06に基づく。匿名のシリーズ一覧、シリーズツリー、個別資料、正規祖先、新着12件の既存公開契約を維持する。下書きの本文・詳細・改訂をDBから選択しない。公開版の所属・順序、未削除、自身と全祖先の公開フラグ、公開版存在、時刻の等号を含む公開開始を同一要求時刻で判定する。個別は自身と祖先および必要な参照先公開ラベル、正規祖先はその経路、シリーズ一覧は根、ツリーは指定シリーズ、最近は公開条件を満たす12件と必要な祖先・参照先に限定する。関連設定は公開可能な対象のみ、語源は公開元が保持するリンク・保存済みラベルを維持し、公開先の綴りに追従する。変更・削除・認可・レスポンス形式・既存の検索等の意味を変更しない。旧読取ストアは同じ公開投影を維持する。以下のPI/TCEは実HTTP・実SQL結果の限定fixture観測断面であり、全入力領域・製品PI全体の形式証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.public.scoped-read.pi |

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
| 公開読取 | eternalia.public.scoped-read.pi/observe |
