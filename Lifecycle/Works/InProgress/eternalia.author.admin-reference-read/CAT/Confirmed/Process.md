---
kind: process
id: eternalia.author.admin-reference-read
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-reference-read
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 992d566329ce0171c8ba4ed2563357f014ad4d69
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.admin-reference-read.pi","eternalia.author.admin-reference-read.tce"]
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: 作者参考資料の限定取得

230 §5・310・420 A-BE01・既存A-ED09・G12の部分Work。作者認可付き、正規シリーズを固定した設定・辞書・年表・作者メモの検索と選択詳細を分離する。検索は名称・本文・所属名称、語義/品詞/語源注記、年値、設定項目の名称/本文、メモ名称/本文について既存のtrim/lowercase/includes、種類・自分自身除外、名称順・最大100件を保持し、結果はID・種類・名称・所属名称のみ。詳細は選択対象の保存済み下書き本文・公開稿有無と種類固有の表示項目（設定項目、語義/品詞/語源名称、文字/品詞、区分内年/共通年）のみ。所属外・削除・異種・不存在を除外し匿名/非作者を拒否。四編集面および既存新規設定/出来事の入力・参照操作による非書込、検索・詳細失敗時の再試行、メモ取得障害時の他資料表示、scope変更時の古い結果非露出を維持。APIパス・SQL投影は既決方向への実装判断。個別編集自身の旧取得経路は後続Workとし、参考資料パネルはその全件データへ依存しない。DB schema/書込/公開API不変。PIは実HTTP/ブラウザ試験断面であり製品Interface/Capability完全証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.admin-reference-read.pi |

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
| 資料取得 | eternalia.author.admin-reference-read.pi/observe |
