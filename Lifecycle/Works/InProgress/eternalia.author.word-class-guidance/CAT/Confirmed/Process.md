---
kind: process
id: eternalia.author.word-class-guidance
cat_version: '0.3'
status: confirmed
process: eternalia.author.word-class-guidance
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: 497e328a1aa4df28615f881059c70af6312483a6
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.word-class-guidance.pi","eternalia.author.word-class-guidance.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 品詞未登録時の案内と管理への移動

320 §4.2/§5、E10、LG-11、A-CW03の既決方向：未登録説明は意味セクションにつき一度、作成画面でも一度。所属言語の正規品詞管理（言語編集）へ到達できること、未保存離脱は既存保護に従うこと。未登録品詞の選択・保存拒否、既登録の品詞選択と保存、下書き・公開境界を維持。説明は日英の自然な短文にし、具体的な配置は意味セクション先頭と作成品詞欄近傍を採用。既存のルート・確認ダイアログ・書込を再利用。新規API、DB、未保存復元方式は追加しない。以下は実HTTP/DB/Chromium有限観測断面であり製品全境界の閉集合の証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.word-class-guidance.pi |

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
| 品詞案内観測 | eternalia.author.word-class-guidance.pi/observe |
