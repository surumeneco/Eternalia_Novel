---
kind: process
id: eternalia.ui.document-title
cat_version: '0.3'
status: confirmed
process: eternalia.ui.document-title
source_refs:
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: f39293bf2bd126a49606d11a0b6e300cc864490d
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.ui.document-title.pi","eternalia.ui.document-title.tce"]
decision_ref: https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
---
# Process: 文書タイトルによる閲覧文脈の識別

400 R-04/R-10/AC-96、320 §2（DADSアクセシビリティ）・A-DS11の採用済み品質契約。WCAG 2.2 2.4.2に対応し、文書タイトルは空にせず、現在の許可された画面の主題または目的を識別できる。既存の主見出し・ブランドを再利用し、SSR、SPA画面遷移、日英切替でも同じ意味を維持する。拒否・不存在・非公開時は安全な状態見出しに一致し、作者専用下書き・非公開資料を匿名文書タイトルへ露出しない。実装判断は既存PageTitleからHeadを宣言し、ホームと見出しの無い遷移状態にブランドの既定値を置く。新規API/DB/画面ナビ・認可は追加しない。以下は実HTTP/Chromiumの有限観測断面であり製品全境界の閉集合の証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.document-title.pi |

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
| 文書タイトル観測 | eternalia.ui.document-title.pi/observe |
