---
cat_version: '0.3'
kind: tce
id: eternalia.reader.etymology-reference.tce
status: confirmed
process: eternalia.reader.etymology-reference
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: ["eternalia.reader.etymology-reference.pi"]
base_revision: 445027ad22501df5125abd47f93e42ed01ee308d
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# TCE: 公開元語源表記・リンク保持

網羅要求: closed

## 振る舞い
| ID | 起点 | 条件 | 結果 | 効果 | 要求 |
| --- | --- | --- | --- | --- | --- |
| hidden | 語源表示 | `入力.参照状態 == "自身非公開"` | 1 | `出力.表示綴り = 入力.公開元表記; 出力.語源上の意味 = 入力.語源上の意味; 出力.同一参照語ID = 真; 出力.語源ID保持 = 真; 出力.参照先取得可 = 偽` | LG-06/G14/PB-18 |
| ancestor | 語源表示 | `入力.参照状態 == "祖先非公開"` | 1 | `出力.表示綴り = 入力.公開元表記; 出力.語源上の意味 = 入力.語源上の意味; 出力.同一参照語ID = 真; 出力.語源ID保持 = 真; 出力.参照先取得可 = 偽` | LG-06/G14/PB-18 |
| scheduled | 語源表示 | `入力.参照状態 == "予約待ち"` | 1 | `出力.表示綴り = 入力.公開元表記; 出力.語源上の意味 = 入力.語源上の意味; 出力.同一参照語ID = 真; 出力.語源ID保持 = 真; 出力.参照先取得可 = 偽` | LG-06/G14/PB-18 |
| unpublished | 語源表示 | `入力.参照状態 == "未公開"` | 1 | `出力.表示綴り = 入力.公開元表記; 出力.語源上の意味 = 入力.語源上の意味; 出力.同一参照語ID = 真; 出力.語源ID保持 = 真; 出力.参照先取得可 = 偽` | LG-06/G14/PB-18 |
| missing | 語源表示 | `入力.参照状態 == "不存在"` | 1 | `出力.表示綴り = 入力.公開元表記; 出力.語源上の意味 = 入力.語源上の意味; 出力.同一参照語ID = 真; 出力.語源ID保持 = 真; 出力.参照先取得可 = 偽` | LG-06/G14/PB-18 |
| public | 語源表示 | `入力.参照状態 == "公開"` | 1 | `出力.表示綴り = 入力.参照先公開綴り; 出力.語源上の意味 = 入力.語源上の意味; 出力.同一参照語ID = 真; 出力.語源ID保持 = 真; 出力.参照先取得可 = 真` | LG-06/G14/PB-18 |
