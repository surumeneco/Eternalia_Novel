---
cat_version: '0.3'
kind: process
id: eternalia.author.series-management-ui
status: confirmed
process: eternalia.author.series-management-ui
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
refs: ["eternalia.author.series-management-ui.pi", "eternalia.author.series-management-ui.tce"]
base_revision: fa389aaaa5654ec99b601c2466604c7183ce10d7
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: シリーズ別作者管理画面

U27、CM-02/12/13、A03/A17/A19/E14。シリーズ管理はメモとタグの正規管理入口を固定されたシリーズIDの下に表示する。作者専用メモの一覧と保存・削除はシリーズ別APIを利用し、同一シリーズのタグ候補を表示する。新規メモの保存と既存メモの更新でタイトル・本文・選択タグを保持し、削除は対象名を確認して改訂番号付きの論理削除APIを呼び出す。取消時は書込みなし。タグ管理は既存の行編集部品を再利用し、シリーズ別APIを利用して行追加・更新・削除する。既存の未所属メモ・タグは移行用の旧経路に残して自動移行しない。本Workは正規管理入口とメモ/タグ管理画面の所属・操作の固定ケースを対象とする。設定側タグ選択との共通化、正規管理呼出しからの復帰・旧経路の廃止は別Work。実Vue観測と実HTTP/DB結合証拠を区別する。

入口の遷移では書き込まない。所属シリーズでメモを更新し、取消後は更新内容を維持する。削除後は再取得できない。新規タグは自系列の一覧にのみ加える。所属の異なるメモやタグを読み書きしない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.series-management-ui.pi |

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
| 系列管理 | eternalia.author.series-management-ui.pi/manage |
