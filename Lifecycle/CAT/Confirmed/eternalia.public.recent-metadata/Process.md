---
cat_version: '0.3'
kind: process
id: eternalia.public.recent-metadata
status: confirmed
process: eternalia.public.recent-metadata
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
refs: ["eternalia.public.recent-metadata.pi", "eternalia.public.recent-metadata.tce"]
base_revision: 01875eca5b987c4a334ca7381813ec74ca6fafa6
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
---
# Process: eternalia.public.recent-metadata

420 A-X02 / U10、320 §2.4、100 PB-03/05/06/18、310の公開情報のみの提供に基づく新着メタデータの読み取り・表示契約。既に実効公開を満たし新着表示対象となった1項目の公開投影から、所属シリーズの公開名称、資料種別、自身の指定公開開始日時、保持公開版の反映日時を読者が区別して取得・閲覧できる。ここで公開開始は実際の初回公開を記録した履歴日時ではなく自身の公開開始設定、公開版更新は下書き更新ではなく現在公開版の反映操作日時を意味する。いずれもUTCのepoch ms。日英表示はJST、著者の名称は翻訳しない。既存の実効公開、祖先制約、公開版の内容・新着順序・リンク・上限を変えない。全体フィードに所属が明示される。本文詳細・新着候補集合の決定、更新の有無・初回/再公開履歴の分類、親単位最新集約PB-19、DBの物理方式はこのWorkの変更範囲外。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.public.recent-metadata.pi |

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
| 公開項目の表示 | eternalia.public.recent-metadata.pi/read-recent |

入力は既に公開条件・新着選択を満たす項目の論理的な公開情報を表し、任意の閲覧者がHTTPで指定する値ではない。検証では合成の公開済み系列/資料を正規データモデル・保存境界で成立させ、実HTTPレスポンスと同じ項目の実DOMを観測する。取得・表示で値を推測せず、公開祖先の名前と公開版の時刻を用いる。欠落は契約違反として観測できるよう出力のnullable値で表す。実際の出力が揃い、全値一致することをTCEの許容結果とする。表示文字列の日時を日英それぞれのJST形式と独立比較する補足回帰を行う。
