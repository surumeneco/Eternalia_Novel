---
cat_version: '0.3'
kind: pi
id: eternalia.timeline.reference-integrity.pi
status: confirmed
process: eternalia.timeline.reference-integrity
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
  - https://drive.google.com/file/d/1Kq3Ubm5cKJopx09DpvrX79Z8mrcvimsJ/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://github.com/surumeneco/Eternalia_Novel/issues/5
refs: []
base_revision: 1f40e90df2c0f11d55950f0cdc92cf54ab2e72f4
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/15X2GtGxr7iO4HrFgi5tmqqRGCKeC5flY/view
---
# PI: 年表基準の保存・公開・取得観測

## 境界
| 相手Process | 方向 |
| --- | --- |
| eternalia.author | 双方向 |

## 項目
| ID | 方向 | Domain | 存在 |
| --- | --- | --- | --- |
| 入力.条件 | 受信 | enum{初回作成,同年区分追加,負正相対年,初回非零,相対年欠損,相対年小数,相対年範囲超過,別系列所属,基準年改変,基準識別改変,基準改名並替,基準参照中削除,最後の区分削除再作成,基準公開版なし,基準より早い公開,基準と同時公開,基準非公開化,基準公開後ろ倒し,非基準非公開化,下書き公開分離,出来事年欠損,導出年範囲境界,公開区分なし,公開基準不整合,非公開対象取得,作者資料参照,初回同時作成} | 必須 |
| 出力.結果 | 送信 | enum{成功,拒否,失敗} | 必須 |
| 出力.状態一致 | 送信 | 真偽 | 必須 |
| 出力.公開一致 | 送信 | 真偽 | 必須 |
| 出力.換算一致 | 送信 | 真偽 | 必須 |
| 出力.非漏出 | 送信 | 真偽 | 必須 |

## 操作
| ID | 方向 | 起点 |
| --- | --- | --- |
| observe | 受付 | 整合観測 |

## 制約
| 式 |
| --- |

有限の独立したfixture断面を実HTTP/DBで検証する。状態一致は成功後の期待するDB下書き/公開版・ID・基準件数・revision、拒否時の前後同一性を比較する。公開一致は匿名API結果と時刻境界の期待値、換算一致は独立の算術期待値（非該当条件では値を生成しないこと）、非漏出は実応答の非公開・別系列データ除外を確認する。すべての断面で該当しない作用を生じていないことを検証する。初回同時作成は2件の要求を同期させ、最終有効区分2件・基準1件、各Rを確認（非基準となる側はR=0を明示）。公開不整合fixtureは検証専用DBでのみ作る。公開基準不整合は成功空配列ではない。非公開対象取得は404、拒否書込みは4xx（改訂衝突409、入力・整合違反400）、内部不整合は5xx。導出年範囲境界はM=9007199254740991、R=E=MからC=18014398509481982、表示基準R=-Mで27021597764222973、負側も対応する厳密値。換算結果は文字列で比較する。欠損Eは0と区別し、未配置情報・正規詳細リンクを残す。資料参照は同一シリーズの基準名・相対年/局所年/基準年、検索結果、別系列拒否、永続状態不変を確認する。これらの具体断面の閉包は任意データ・全時刻の不変条件の形式証明ではない。
