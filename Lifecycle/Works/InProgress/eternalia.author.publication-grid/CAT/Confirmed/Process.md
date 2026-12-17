---
kind: process
id: eternalia.author.publication-grid
cat_version: '0.3'
status: confirmed
process: eternalia.author.publication-grid
source_refs:
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
base_revision: 0f39fd4373fbbacbd57a36b8df0838d4a08c9b4b
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.publication-grid.pi", "eternalia.author.publication-grid.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: シリーズ公開管理の比較・絞込・一括結果

PB-05/06、320 A16/§4.3/§5、230 §3.2/3.3/5、400 AC-94/R-07/R-11、A-PB09・A-GR08。作者の当該シリーズ内の4領域の資料を、シリーズ自身・別シリーズを除いて、名称・種別・必要所属・自身設定・公開版有無・公開日時（JST）・実効状態・操作を行列対応で比較できる。狭幅では表だけを横スクロール可能とし、名前と操作にキーボードで到達できる。領域・資料種別・名称/所属・状態・JST公開日時範囲の既決フィルタを組み合わせ、日時の新旧順を選択可能。開始/終了は指定時刻を含み、未設定日時は範囲条件に一致しない。空欄は片側無制限、逆転・不正な範囲は明示して一括操作を停止する。選択件数と表示中選択件数を区別し、非表示選択があれば対象を明示し、解除または条件復帰まで一括操作を停止する。既存の明示解除方針を維持する。確認時の対象ID・改訂・操作を固定し、必要所属を含む全対象と日時への影響を示す。取消では選択・日時入力を保持し書込みなし。実行後、成功・失敗・不明を行に対応づけ、成功のみ選択解除、失敗と不明を保持する。不明の再送を防止し、最新取得成功後に作者が確認・解除できる。読戻し失敗を成功扱いせず、前回の表示と入力を保持し、最新取得まで更新を止める。別行の未保存日時を消さない。別系列・対象外行の変更なし。既存の公開版作成/設定変更/日時編集の意味、API、DBは変更しない。一括日時変更・PB-18再公開とU26文言の整合は別Work。観測は隔離DB・実HTTP・実Chromiumによる固定シナリオであり全入力の一般証明ではない。

公開日時で三行を絞り込んで選択する。確認中・取消では保存済みの公開状態は変わらない。一件成功、一件競合、一件の応答喪失では競合行と結果未確認行を残す。読戻しで確認できた行を選択解除し、競合行のみ再試行する。保存後の読戻しに失敗した行の再操作は確認まで保留する。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.publication-grid.pi |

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
| 公開管理操作 | eternalia.author.publication-grid.pi/batch |
