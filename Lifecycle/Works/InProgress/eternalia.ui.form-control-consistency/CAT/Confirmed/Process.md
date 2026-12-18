---
kind: process
id: eternalia.ui.form-control-consistency
cat_version: '0.3'
status: confirmed
process: eternalia.ui.form-control-consistency
source_refs:
  - https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
  - https://drive.google.com/file/d/17s8_TaV_Uls8oDiBG2iVscXO9kX7M1_q/view
  - https://drive.google.com/file/d/1fhqCVP1cfsBXN4QRGBT--UzaCh-wgNtA/view
base_revision: f8fc8a3b4a4a5dc45f5c9cdddc878b003aec7d45
semantic_contract: markdown-v2
language: ja
refs: ["eternalia.ui.form-control-consistency.pi","eternalia.ui.form-control-consistency.tce"]
decision_ref: https://drive.google.com/file/d/1I7o6XHzRCqDZXxnL265oA1hZ8VifoNrA/view
---
# Process: 共通フォームの入力面

220の11/27採用原則③④、230 §6、420 A-DS02/A-DS05。単行入力・検索・数値/日時・選択・複数行入力の同じ入力面は共通の枠、背景、文字、内側余白とラベルからの距離を用いる。区別できる入力境界、フォーカス・無効・項目別エラーを維持する。ラベルは入力の上、狭幅で親領域に収める。グリッド内日時・ページ移動のコンパクト配置、年入力幅、本文執筆の幅/高さ/余白、チェックボックスの配置は固有の役割として維持する。色は旧roleを再利用し、枠と入力背景のコントラスト3:1以上、通常入力の最小高さは既存操作面tokenを使う実装候補。DADS input-text/usage、select/usageに照合。仕様の方向性は既決、具体寸法は実装判断で利用者視覚受入は別。入力値、バリデーション、権限、ルーティング、API、DBを変更しない。

必須の名称を空にして入力を検証すると、その欄にエラーを関連付ける。再入力後は値を保ち、キーボード焦点を識別できる。入力の高さや色、枠、余白と収容幅の測定は入力欄の操作とは別に、実ブラウザの観測側で行う。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.ui.form-control-consistency.pi |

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
| 必須欄編集 | eternalia.ui.form-control-consistency.pi/edit |
