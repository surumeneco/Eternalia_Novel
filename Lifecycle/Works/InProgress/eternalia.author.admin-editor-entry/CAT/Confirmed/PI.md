---
kind: pi
id: eternalia.author.admin-editor-entry.pi
cat_version: '0.3'
status: confirmed
process: eternalia.author.admin-editor-entry
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 4edf61ae98ddc334df3eee23c6754d0ad4fc2df2
semantic_contract: markdown-v2
language: ja
refs: []
decision_ref: https://drive.google.com/file/d/1G4q4DbJZdOk7jIfgvuZu0a2e4L1LIMti/view
---
# PI: 作者編集入口の実HTTP応答断面

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.ui | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.断面 | 受信 | enum{編集入口} | 必須 |
| 出力.正規HTTP | 送信 | 整数 | 必須 |
| 出力.正規応答 | 送信 | 文字列 | 必須 |
| 出力.異系列応答 | 送信 | 文字列 | 必須 |
| 出力.異種応答 | 送信 | 文字列 | 必須 |
| 出力.不存在応答 | 送信 | 文字列 | 必須 |
| 出力.削除応答 | 送信 | 文字列 | 必須 |
| 出力.匿名HTTP | 送信 | 整数 | 必須 |
| 出力.非作者HTTP | 送信 | 整数 | 必須 |
| 出力.キャッシュ制御 | 送信 | 文字列 | 必須 |
| 出力.正規種別数 | 送信 | 整数 | 必須 |
| 出力.SSR非対象本文 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 編集入口確認 |

## 制約
| 式 |
| --- |

応答文字列admitted/deniedは実status 200かつJSONがそれぞれ厳密に {"admitted":true}/{"admitted":false} であった場合のみ得られる。その他は実statusとbodyを区別して記録する。正規種別数は実要求の一致数。SSR非対象本文は検証fixtureで独立に作成した私的本文が初期HTMLに含まれたかの観測値。
