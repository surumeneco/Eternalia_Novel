---
cat_version: '0.3'
kind: process
id: eternalia.author.canonical-form-context
status: confirmed
process: eternalia.author.canonical-form-context
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.canonical-form-context.pi", "eternalia.author.canonical-form-context.tce"]
base_revision: 02e281c151a03e4b0761727d716a749e01549388
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 正規作成・編集の固定種別と所属表示

U09、U20、320 E01〜E13、A-ED02/A-IA10 に基づく。正規作成URLによって種別が確定する12種では無効な種別選択欄を表示せず、確定種別を読み取り表示する。親がシリーズの資料はシリーズ再選択も重複する属性表示も行わない。部では親編、章では親編と部、設定ではカテゴリ、設定項目では親設定、単語と文法では言語、出来事では年代区分を読み取り表示する。正規編集時にも対応する所属を明示する。親設定への既存復帰導線と出来事の年入力内の親表示を維持し、同じ親を重複表示しない。既存の認証・所属検証・種別不正拒否、作成/編集入力、下書き/公開の分離を変えない。表示するだけでは書込みを行わず、確定種別や所属をフォームから変更できない。ただし既存設定の明示カテゴリ移動操作は別契約として維持する。旧Studioの汎用作成を利用する経路では種別選択を維持する。本Workは12種の正規作成・正規編集の画面観測断面を対象とし、旧Studio廃止や全固有入力項目の完成を意味しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.canonical-form-context.pi |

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
| 編集操作 | eternalia.author.canonical-form-context.pi/operate |
