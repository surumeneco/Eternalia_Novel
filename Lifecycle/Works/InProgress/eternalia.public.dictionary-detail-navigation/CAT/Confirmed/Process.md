---
kind: process
id: eternalia.public.dictionary-detail-navigation
cat_version: '0.3'
status: confirmed
process: eternalia.public.dictionary-detail-navigation
source_refs:
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
base_revision: 486b779f8fee8ef767abf00cbcd628d66329fee8
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.public.dictionary-detail-navigation.pi","eternalia.public.dictionary-detail-navigation.tce"]
decision_ref: https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
---
# Process: 辞書詳細と文法の正規往復

320 R16/R17の既決契約。言語詳細から同一言語の単語一覧へ、文法詳細から所属言語の詳細へ、操作対象を明示した導線を提供する。文法の本文、言語名文脈、公開祖先・文法公開境界、正規直リンク、章の目次リンクは維持する。実装判断として既存詳細末尾のリンク配置と公開祖先由来のlanguageHomeを再利用し、日英の対象別ラベルを付与する。API/DB・本文・公開制御は変更しない。以下は実HTTP/DB/Chromiumの有限観測断面であり製品全境界の閉集合の証明ではない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.public.dictionary-detail-navigation.pi |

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
| 辞書詳細観測 | eternalia.public.dictionary-detail-navigation.pi/observe |
