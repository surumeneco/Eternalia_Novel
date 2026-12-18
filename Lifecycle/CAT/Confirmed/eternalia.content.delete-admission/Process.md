---
cat_version: '0.3'
kind: process
id: eternalia.content.delete-admission
status: confirmed
process: eternalia.content.delete-admission
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: ["eternalia.content.delete-admission.pi", "eternalia.content.delete-admission.tce"]
base_revision: dc6d2730f048e2cb1938f65c8f7ec57142ec45eb
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---

# Process: eternalia.content.delete-admission

CM-10（G15、2026-12-02採用）: 未公開（公開版なし・予約なし）または自身を非公開指定済みの対象は、独立管理の有効な子/参照元がない場合に論理削除できる。公開版ありで自身公開指定中の対象は閲覧可能性や予約・祖先遮断に関わらず拒否。削除済みの子・参照元は監査データとして保持し、有効な依存ではない。現存する下書き・保持中公開版の子と設定関連・語源参照の双方を確認し、競合・有効依存では非変更。削除時も元の下書き/公開版/IDを保存し通常一覧と公開投影から除く。ここでは実際のドメイン関数の固定代表断面を検証する。一般的な全参照グラフの形式証明、DB・UI境界の証明は別途必要。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.content.delete-admission.pi |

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
| 削除条件検証 | eternalia.content.delete-admission.pi/check |
