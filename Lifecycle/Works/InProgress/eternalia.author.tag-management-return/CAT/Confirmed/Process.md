---
cat_version: '0.3'
kind: process
id: eternalia.author.tag-management-return
status: confirmed
process: eternalia.author.tag-management-return
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.author.tag-management-return.pi", "eternalia.author.tag-management-return.tce"]
base_revision: 6e6cf229958b83af20188b7ddba180db6d883671
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: シリーズ共通タグ選択の管理呼出しと復帰

CM-12、ST-04、CM-02、U23、A19/E07/E14、AC-48/58に基づく、既存設定編集とシリーズ所属メモ編集の共通操作契約。タグ管理は現在のシリーズに固定し、既存の正規タグマスタ管理の機能・参照中削除拒否・改訂・離脱確認をそのまま利用する。タグ選択の関連付け操作は親フォームの未保存バッファだけに作用し、マスタ自身の編集や親の保存・公開とは異なる。

物理方式は採用済みCM-12の二択のうち同じ管理部品のモーダル表示とする。親フォームを再初期化せず、タグ管理呼出しから復帰するまで対象、タイトル、本文、改訂、その他の入力、選択IDと順序、スクロール位置を保持する。管理の終了を許可した場合だけ最新の同一シリーズ候補を再取得し、失敗なら直前候補を保持して失敗を明示する。取得で選択済みタグを黙って解除しない。離脱取消なら管理画面と未保存マスタ入力を維持する。候補の検索は名称・グループの表示絞込であり、選択集合を変更しない。追加・解除は対象タグだけを変更し、既選択の重複を認めない。新規設定作成画面・旧未所属データ移行と旧経路廃止は別作業。

本Processは親Draft eternalia.author.tag-picker のうち、実ブラウザの操作結果から独立に観測できる受入断面を検証する。全データ値を含む親Draftの任意長構造値契約を置き換えない。出力はUIとAPI要求を観測した関係の真偽であって、製品APIが検証結果の真偽を送信する設計を要求しない。検証は両編集画面に適用し、各画面の実際の入力・選択・候補・要求を取得して比較する。形式モデルの閉包は宣言した観測結果の許容関係に限定し、任意長集合の生成制約を解消したという意味ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.tag-management-return.pi |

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
| 編集操作 | eternalia.author.tag-management-return.pi/operate |
