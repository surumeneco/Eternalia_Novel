---
cat_version: '0.3'
kind: process
id: eternalia.author.tag-picker
status: draft
process: eternalia.author.tag-picker
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
refs: ["eternalia.author.tag-picker.pi", "eternalia.author.tag-picker.tce"]
base_revision: 21804af5bcddc7aa183fc02ccdb5b67b5cd11e10
semantic_contract: markdown-v2
language: ja
---
# Process: シリーズ共通タグ選択・タグ管理からの復帰

CM-12/ST-04/CM-02、U23、A-MT06。既存設定編集とシリーズ所属メモ編集が同じシリーズのタグ候補を参照する。タグの追加選択と関連付け解除は編集バッファだけを変更し、保存・公開は別操作。既存のタグID、タイトル、本文、改訂番号、その他の編集中項目をタグ管理への呼出し・復帰や候補再取得で失わない。管理画面本体はA19の既存AdminMasterCatalogを再利用する。管理操作の保存・競合・参照中タグ削除拒否と離脱保護は既存契約を維持。公開タグ名スナップショットは不変。

実装方式として、CM-12に明記された同一管理部品のモーダル表示を選択する。CM-12が許容する復帰方式の一つであり、フォーム再初期化を避ける。再取得失敗または応答のシリーズ不一致では候補を成功更新扱いせず、入力バッファと以前の選択を保持し、失敗を明示する。消えた選択済みタグを黙って解除しない。候補の再取得はタグ管理本体の保存結果とは別の観測。復帰許可時は再取得結果を反映した後に元画面へ戻り、復帰取消時は管理を継続して再取得しない。旧未所属メモ・タグの移行、旧API廃止、新規設定作成画面の接続、DB制約の変更は本Work外。本Workは候補再取得・管理呼出し/復帰・タグ関連付けを対象とする。管理画面のCRUD自体は既存のシリーズ別管理契約を再利用し、タグ関連付けがマスタ削除や本文保存を発生させないことを維持する。閉鎖時はマスタ側の未保存行に対する既存確認を利用し、取消なら管理を継続する。検索はタグ名とグループで候補を絞り込み、選択済みタグを変更しない。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.author.tag-picker.pi |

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
| タグ操作 | eternalia.author.tag-picker.pi/operate |
