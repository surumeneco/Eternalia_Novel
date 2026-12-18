---
kind: pi
id: eternalia.public.language-following.pi
cat_version: '0.3'
status: confirmed
process: eternalia.public.language-following
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
base_revision: a56aac62ea143cb489cb758a0e56848e910fca69
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# PI: 読者の文字・後続関係閲覧の検証断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.reader | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{最大文字数} | 必須 |
| 出力.比較情報保持 | 送信 | 真偽 | 必須 |
| 出力.反復抑制 | 送信 | 真偽 | 必須 |
| 出力.選択関係一致 | 送信 | 真偽 | 必須 |
| 出力.公開境界保持 | 送信 | 真偽 | 必須 |
| 出力.狭幅操作 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 言語詳細閲覧 |

## 制約
| 式 |
| --- |

実公開言語120文字・文字IDと表示順・自己後続・0件・最大関係、品詞と文法、公開版と未反映下書きを対照する。1280/320pxで文字・発音・語頭/語末・手動順、全行の長い後続一覧非反復、選択先IDと順、切替・閉鎖、空言語、表内スクロールと公開境界・読取不変を観測する。
