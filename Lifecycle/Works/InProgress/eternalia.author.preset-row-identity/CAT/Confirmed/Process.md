---
kind: process
id: eternalia.author.preset-row-identity
cat_version: '0.3'
status: confirmed
process: eternalia.author.preset-row-identity
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: 9d8578548ebe0e1459e7521e8d0ee8317e6e0951
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.author.preset-row-identity.pi","eternalia.author.preset-row-identity.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: カテゴリ設定項目プリセットの連続編集

320 RepeatCollection・E06、420 A-LC05、U02の既決要求を対象にする。項目名が同一でも各編集行を区別し、入力編集・順序変更・追加削除で存続行の操作対象と入力を保持する。行移動後は同一行の操作へフォーカスを維持し、境界で移動不可になった場合は同一行の逆方向操作へ移す。削除した行のフォーカスは次行、末尾なら前行、空なら追加操作へ戻す（320の連続操作フォーカスを具体化する局所実装判断）。既存の名称・本文の配列、順序、30件上限、破損データを上書きしない契約、既存設定への非再適用、既存API・DBを維持する。編集行の識別はUI内に限定し、永続ID・DB変更は導入しない。PIは既決の実ブラウザ観測範囲であり、全Interface/Capabilityを証明しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.preset-row-identity.pi |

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
| プリセット編集 | eternalia.author.preset-row-identity.pi/observe |
