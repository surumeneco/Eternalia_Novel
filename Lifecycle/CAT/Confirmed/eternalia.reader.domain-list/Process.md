---
cat_version: '0.3'
kind: process
id: eternalia.reader.domain-list
status: confirmed
process: eternalia.reader.domain-list
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.reader.domain-list.pi", "eternalia.reader.domain-list.tce"]
base_revision: 18213ed7784434aa7b95c1263f9620577fcd4363
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---
# Process: eternalia.reader.domain-list

言語ホームには公開された品詞・短い意味を保存順で示し、語義検索と品詞絞込は同じ意味で成立する場合に一致、綴り一致は指定品詞の意味があれば一致とする。公開単語の文字順基準の綴り昇順を維持。カテゴリホームの名称昇降順、件数、条件解除、条件なし0件と絞込0件を区別し、公開タグ・概要など選択に必要な情報を示す。

根拠: 100 LG-07/ST-09、320 R11/R15/§4.2/§5、420 A-RD04/CW04/CW06。以下は実在する保存済みシリーズと公開・作者データを持つ独立の試験フィクスチャによる各要求断面を対象とする。取得失敗・不存在・非公開・匿名など必要な状態は実際のHTTPとブラウザ観測から判定する。各出力は独立の試験フィクスチャと実ブラウザDOMから判定する。認証とサーバー公開判定自体は別責務であり、このWorkだけで全状態の検証完了とはしない。

辞書では語義と品詞の同時一致、綴り一致、不一致、条件解除、言語に公開語がない状態を区別する。設定一覧では名称の降順を選べる。空表示は未公開と条件不一致とを混同しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.reader.domain-list.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain | Available on |
| --- | --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 一覧条件変更 | eternalia.reader.domain-list.pi/list |
