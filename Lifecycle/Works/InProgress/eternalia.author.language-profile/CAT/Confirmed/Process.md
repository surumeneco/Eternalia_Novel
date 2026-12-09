---
cat_version: '0.3'
kind: process
id: eternalia.author.language-profile
status: confirmed
process: eternalia.author.language-profile
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
refs: ["eternalia.author.language-profile.pi", "eternalia.author.language-profile.tce"]
base_revision: f77c028a70a569d76a308f6ad3a2562c80066acc
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 言語プロフィールの作成・編集・公開

100 LG-01、230 §3.1/3.2、320 E09/R14/R16。作者は言語の使用時期と概要を作成時及び編集時に入力・保存できる。使用時期は文字列（既存detailsの最大10000 UTF-16単位、空欄可）であり、年代区分への参照や新たな年月日構造を要求しない。使用時期のみの未保存変更でも取消時に確認して保持する。保存は公開稿を変更せず、明示公開された言語の使用時期だけを既存公開境界から取得・表示する。他種別の同名内部属性、下書き及び非公開言語は漏出させない。読者辞書ホームと言語詳細に意味ラベルを伴う値を表示し、未設定値・内部キーを表示しない。言語編集内に当該言語の文法一覧・追加・個別編集導線を設け、既存独立公開状態と順序を保持する。言語新規作成後の文法編集は正規個別編集へ。文字・品詞の既存処理と公開制御を変更しない。

本Workの観測断面は認証済み作成/編集DOM、送信ペイロード、取消の実行、実ドメインの公開投影と公開読者DOM、文法子一覧。API/Router fixtureと実ドメイン実行を区別し、全データ/実DB境界の証明とはしない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.language-profile.pi |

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
| 検証 | eternalia.author.language-profile.pi/operate |
