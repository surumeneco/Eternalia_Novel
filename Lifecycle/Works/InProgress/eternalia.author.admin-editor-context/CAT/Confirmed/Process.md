---
kind: process
id: eternalia.author.admin-editor-context
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-editor-context
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
base_revision: 64ac5015b111165cf24603ff1a1fd781dd2e9b90
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-editor-context.pi", "eternalia.author.admin-editor-context.tce"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: 作者正規編集・作成の必要データ読取

230 §5、310（12/02第9回承認）、100 ST-02/03/05、LG-05/06/08、WR-07、CM-06、200の正規対象を具体化する。作者認可と正規種類/親/シリーズ所属・未削除を確認し、編集対象の完全な下書き（章はページを含む）・改訂・自身公開設定、下書き祖先・公開版祖先の必要メタ情報を返す。作成は正規親の文脈のみ、シリーズ新規作成は既存資料不要。別資料の本文・ページ・不要details、公開版の本文/detailsを返さない。設定編集/作成は同一シリーズのカテゴリ/関連設定ラベル、設定編集は自身の項目順/公開状態、言語編集は自身の文法一覧、単語編集は同一シリーズの言語/単語ラベルと自身の言語の品詞・文字規則及び同言語下書き/公開綴り、単語作成は自身の言語の品詞、設定作成は親カテゴリのプリセット、出来事は所属区分の換算値を保持する。衝突先の編集取得は同シリーズの指定単語に限定する。匿名/非作者を拒否、no-store・同一読取のサーバー時刻、誤所属/誤種別/不存在/削除対象は空。保存・公開・未保存保護・作成・同綴引継ぎの意味は変更しない。物理APIパスとDTOは実装判断。以下は具体fixtureにおける実HTTP/ブラウザ観測断面であり、全入力領域の形式証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.admin-editor-context.pi |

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
| 正規編集読取 | eternalia.author.admin-editor-context.pi/observe |
