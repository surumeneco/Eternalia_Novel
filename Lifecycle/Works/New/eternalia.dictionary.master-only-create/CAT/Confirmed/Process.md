---
cat_version: '0.3'
kind: process
id: eternalia.dictionary.master-only-create
status: confirmed
process: eternalia.dictionary.master-only-create
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
refs: ["eternalia.dictionary.master-only-create.pi"]
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---

# Process: 単語の意味の必須品詞参照照合

LG-05/11（2026-12-02採用）に従い、各意味の品詞指定の有無と所属言語のマスタへの実参照を照合する既存ドメイン関数の境界。未指定、未登録、他言語のみの品詞は不許可。作成・既存単語の保存・新たな公開版への反映で全意味を照合する。既存データの読取・未保存入力には適用せず、自動補完・削除を行わない。意味配列の最小件数、語源参照必須性、公開側品詞ラベルの投影は本Workの変更外。

## 契約

閉世界: 真

照合関数は指定の有無と実所属マスタ照合結果を入力として許否を返す。照合のみで保存状態・公開版を変更しない。全意味への適用と永続化不変性は実ドメイン・HTTPの独立回帰で確認する。

## 境界

| PI |
| --- |
| eternalia.dictionary.master-only-create.pi |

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
| 品詞照合 | eternalia.dictionary.master-only-create.pi/check |
