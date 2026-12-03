---
cat_version: '0.3'
kind: process
id: eternalia.ui.reading-page-controls
status: confirmed
process: eternalia.ui.reading-page-controls
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
refs: ["eternalia.ui.reading-page-controls.pi", "eternalia.ui.reading-page-controls.tce"]
base_revision: c0f09bdf6dc7ec83a2389b97e5b2e759959948e0
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: eternalia.ui.reading-page-controls

100 UX-05、420 U11/A-RD08/A-RD13、320 R09、400 AC-33/R-10で明示された本文上下のページ送りの往復契約。公開章の複数ページをJavaScript有効で閲覧する利用者が、初期の第1ページを読み終えて下側から第2ページへ移動し、直後に上側から第1ページに戻る。上下の現在位置・総ページ数・表示本文が同期し、上側の戻る操作が表示範囲内で可能であることを要求する。先頭/末尾の無効操作も位置を保持する。本文の順序、ルビ、公開境界、章末の前後章導線、JSなし全ページSSRを維持する。具体部品・スクロール/フォーカス実装は規定しない。操作面の大きさはDADS優先の既決方針に基づく44 CSS px以上を補足実DOM検査する。全ページ間の反復・境界、作者プレビュー、日英、画面幅は既存・追加回帰で検証する。本WorkのTCEは要求で明示された下側から次・上側から前の往復に限定し、読者全体の仕様閉包を主張しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.reading-page-controls.pi |

## 仕様状態
| ID | Domain |
| --- | --- |

## 観測能力
| ID | 情報源 | Domain | Available on |
| --- | --- | --- | --- |

## 作用能力
| ID | 対象 | Domain |
| --- | --- | --- |

## 起点
| ID | 由来 |
| --- | --- |
| 本文ページ往復 | eternalia.ui.reading-page-controls.pi/page-roundtrip |

入力は既存章のページ数（現行保存上限1000）。出力は実DOMで観測した初期、下側次移動後、上側前移動後のページ番号及び上下の総数。本文ページ番号はテスト準備で保存した識別可能なページ本文から得る。未表示/欠落/解釈不能はnullであり、操作不能による未到達もnull。上側復帰可視は下側次操作直後の上側前ボタンが有効で、現在のviewport内に操作面があるという観測。テスト自身がスクロールして成立させない。
