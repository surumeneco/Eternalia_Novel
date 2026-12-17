---
kind: process
id: eternalia.author.admin-grid-filters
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
refs: ["eternalia.author.admin-grid-filters.pi", "eternalia.author.admin-grid-filters.tce"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: 管理一覧の既定検索・日時範囲

CM-14（2026-12-02第8回採用方向）、230 §3.2/5、320 A02–15に基づく。12種管理一覧で対象名を大文字小文字を区別せず検索し、既存の所属、タグ、品詞、意味、並べ替え、作者認可、公開状態の意味を保持する。絞込結果が0件でも解除できる。日時の具体的実装判断は一度に1種の作成、下書き更新、公開版更新、公開開始の選択と、JST開始・終了の片側/両側指定（入力された境界時刻を含む）。日時未記録は範囲条件の対象外、未指定・逆転・不正時は日時絞込を適用せず、逆転・不正は明示する。名称と所属等の既存条件は維持する。新規作成はサーバ時刻（プリセット項目も含む）、旧作成時刻不明はnull、保存・公開・削除などで作成日時を変えない。対象日時の値と件数を一覧で確認可能とし、作者専用投影以外に追加しない。公開管理PB-06・書込権限・公開投影・既存データは不変。

名称は大文字小文字を区別しない一致関係で分類する。作成日時の境界に一致する対象行、その直前の先行行、作成時刻が不明な旧行を区別する。期間が有効なとき旧行は除き、逆転時は名称だけを適用する。解除は両条件を消す。全種別と残りの日時項目、作成時刻の保存、認可は別途実接続で照合する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.admin-grid-filters.pi |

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
| 絞込変更 | eternalia.author.admin-grid-filters.pi/filter |
