---
cat_version: '0.3'
kind: pi
id: eternalia.public.recent-metadata.pi
status: confirmed
process: eternalia.public.recent-metadata
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
refs: []
base_revision: 01875eca5b987c4a334ca7381813ec74ca6fafa6
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# PI: eternalia.public.recent-metadata.pi

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.public.recent-reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.所属名 | 受信 | 文字列 | 必須 |
| 入力.種別 | 受信 | enum{chapter,tip,tipSection,word,grammar,event} | 必須 |
| 入力.公開開始 | 受信 | 整数[0..253402300799999] | 必須 |
| 入力.公開版更新 | 受信 | 整数[0..253402300799999] | 必須 |
| 出力.API所属名 | 送信 | 文字列 またはnull | 必須 |
| 出力.API種別 | 送信 | enum{chapter,tip,tipSection,word,grammar,event} またはnull | 必須 |
| 出力.API公開開始 | 送信 | 整数[0..253402300799999] またはnull | 必須 |
| 出力.API公開版更新 | 送信 | 整数[0..253402300799999] またはnull | 必須 |
| 出力.表示所属名 | 送信 | 文字列 またはnull | 必須 |
| 出力.表示種別 | 送信 | enum{chapter,tip,tipSection,word,grammar,event} またはnull | 必須 |
| 出力.表示公開開始 | 送信 | 整数[0..253402300799999] またはnull | 必須 |
| 出力.表示公開版更新 | 送信 | 整数[0..253402300799999] またはnull | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| read-recent | 受付 | 公開項目の表示 |

## 制約
| 式 |
| --- |
| `UTF16長(入力.所属名) >= 1 かつ UTF16長(入力.所属名) <= 150` |

入力の所属名は公開版を持つ系列の既存の有効な名称。日時は日時表示対応範囲のUTC epoch ms。種別は現行新着対象6種。表示日時はtime要素のdatetimeにより同じ瞬間の値として観測し、表示種別は翻訳した資料種別、所属名は翻訳なしの公開名称。欠落・未解釈はnullであり空文字や0とは区別する。
