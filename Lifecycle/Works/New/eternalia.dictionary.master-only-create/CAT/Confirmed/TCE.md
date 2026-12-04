---
cat_version: '0.3'
kind: tce
id: eternalia.dictionary.master-only-create.tce
status: confirmed
process: eternalia.dictionary.master-only-create
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
refs: ["eternalia.dictionary.master-only-create.pi"]
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---

# TCE: 単語の必須品詞照合

網羅要求: closed

## 振る舞い

| ID | 起点 | 条件 | 結果 | 効果 |
| --- | --- | --- | ---: | --- |
| none | 品詞照合 | `否定(入力.品詞指定あり)` | 1 | `出力.登録可 = 偽` |
| member | 品詞照合 | `入力.品詞指定あり かつ 入力.品詞が所属言語マスタ内` | 1 | `出力.登録可 = 真` |
| absent | 品詞照合 | `入力.品詞指定あり かつ 否定(入力.品詞が所属言語マスタ内)` | 1 | `出力.登録可 = 偽` |

## 適用境界

作成・保存・明示的な公開版更新の受付で各意味の実所属言語マスタを照合する。未指定時はマスタ内フラグにかかわらず不許可。空配列の許否はここで変更しない。保存済み不適合値を読取時に消去・補完しない。
