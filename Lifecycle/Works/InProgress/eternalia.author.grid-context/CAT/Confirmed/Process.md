---
kind: process
id: eternalia.author.grid-context
cat_version: '0.3'
status: confirmed
process: eternalia.author.grid-context
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 1deece15594de33729c5f34939e6a25575a89e22
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.grid-context.pi","eternalia.author.grid-context.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 正規管理一覧の現在地

320 §2.4・§3.2 A02/A05–15、230 §3、420 A-IA02/U09/U20の採用済み情報設計から、既存のシリーズ一覧および11種のシリーズ別管理一覧へ適用する。認証済み・取得正常時、ホーム→管理ホーム→シリーズ一覧→確定シリーズ名→正規領域（領域ホームと現在画面が同一経路なら重複させない）→現在地を提示。現在地は非リンク、祖先は正規経路。シリーズの所属をURLから取得し、他シリーズのqueryで変更しない。取得失敗・認証不可時は未確認/過去のシリーズ名称をパンくずに出さない。再取得成功後は正しい名称・正規祖先を復旧する。320pxで長名が識別できること。年表ホームは年代区分一覧、辞書ホームは言語一覧と同一正規経路なので自己リンクを作らない。既存の管理表・親選択・作成/編集/並べ替え・公開判定・認証を維持する。

このArtifactは採用済み要求の管理一覧断面への具体化であり、新規の製品要求や別途承認を仮定しない。PI出力は実画面の表示・リンク・所属を有限フィクスチャから観測する分類であり、実Interface/能力の全閉集合や他画面の証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.grid-context.pi |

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
| 管理一覧の閲覧 | eternalia.author.grid-context.pi/open |
