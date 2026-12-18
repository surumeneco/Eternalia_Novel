---
cat_version: '0.3'
kind: process
id: eternalia.publication.jst-zero-second-normalization
status: confirmed
process: eternalia.publication.jst-zero-second-normalization
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: ["eternalia.publication.jst-zero-second-normalization.pi", "eternalia.publication.jst-zero-second-normalization.tce"]
base_revision: 961d291f493df219ac36cf88108d302d680c51ef
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
---

# Process: eternalia.publication.jst-zero-second-normalization

PB-05・230 §4のJST日時の秒00正規化・420 A-X17。既存の公開日時入力変換のうち、同じ有効な分精度の日本標準時を `YYYY-MM-DDTHH:mm:00` と表した場合に受理し、従来の分精度表記と同じUTC Epoch millisecondsを返す責務。利用者が決定したJST入力とUTC保存を変更しない。既存の分精度・非ゼロ秒・無効日付拒否・公開判定・表示の各要件は既存回帰で保持する。全日時変換・公開制御の閉包を主張しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.publication.jst-zero-second-normalization.pi |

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
| 秒ゼロ日時入力 | eternalia.publication.jst-zero-second-normalization.pi/normalize |

## 適用境界

論理入力 `入力.日時分` は JST 1970-01-01T09:00 を原点とする分数である。JST 9999-12-31T23:59 までの、既存の4桁年・非負Epochの有効な分精度日時を一意に表す。テストDriverはこの値からJSTの暦表現を独立生成し、実 `parseJstLocalDateTime` に明示秒 `:00` を含む文字列を渡す。数値入力を製品APIに追加する意味ではない。負Epochや無効暦は今回の修正対象ではなく、既存の拒否挙動を維持する。
