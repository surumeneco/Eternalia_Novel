---
cat_version: '0.3'
kind: process
id: eternalia.dictionary.duplicate-editor-handoff
status: confirmed
process: eternalia.dictionary.duplicate-editor-handoff
source_refs:
  - https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
  - https://drive.google.com/file/d/1vfmUqtU6WItN6FAsPNUz6fN2Ezi4Sw-j/view
  - https://github.com/surumeneco/Eternalia_Novel/issues/209
refs: ["eternalia.dictionary.duplicate-editor-handoff.pi", "eternalia.dictionary.duplicate-editor-handoff.tce"]
base_revision: aafcfb5a9e8ac643eb8cf9052697b9bde462773e
semantic_contract: markdown-v2
language: ja
decision_ref: https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view
---
# Process: 同綴拒否後の作者編集引継ぎ

LG-08、#209、320 §4.2.1。新規作成POSTと改名PATCHの双方で、同一言語の既存語IDを伴う同綴拒否が返った場合、対象の最新下書きと所属・保持公開スペルを取得し、全意味・語源を追加可能であることを確認して、既存語の正規編集へ移行する。既存語のタイトルや本文・他項目、保存済み元語と衝突先の下書き/公開版は変更しない。引継ぎは未保存であり追加のAPI書込みをしない。成功を実際の表示・全追加後にだけ案内する。衝突先の取得不能、別言語/別シリーズ/自己/衝突解消、上限超過・構造/参照不正、送信中の元入力変更、正規遷移拒否、移行先再取得失敗時は元入力を全て保持し失敗を明示する。遷移後に失敗したときは、クライアント内の一回限りの引継ぎ状態から元画面へ復旧する。復旧経路の更なる障害時も入力を破棄せず再試行可能にする。元語義の複製は新IDを付与して語源参照と内容を保持する。入力の意味配列以外の項目は既存語へ自動反映しない。実装設計として元の下書きに対する意味以外の未保存変更がある場合は元入力保持で停止する（対象外の本文等を無断で失わない）。単語編集を実行するVue画面の表示・入力・要求を観測する。PIの条件は個別HTTP/ルータ試験環境の故障断面、出力は実画面/操作の射影であり、API/DB/実Nuxt全体の正式合格を主張しない。全意味列の位置・内容は別の実値回帰と重複しない境界で照合する。 復旧遷移拒否後の再試行を含む断面は、初回復帰の拒否時点の失敗通知・復旧操作の提示と、利用者がその操作を行った後の元画面・入力を連続して観測する。初回復帰拒否の時点で復旧済みとは扱わない。意味を追加しない合法な空意味の衝突は、既存語への移行と追加なしの案内を区別し、既存意味を変更しない。認証失効・ブラウザ終了後の永続復元は本境界外（私的入力をURLや永続ストレージへ保存しない）。

## 契約
閉世界: 真

## 境界
| PI |
| --- |
| eternalia.dictionary.duplicate-editor-handoff.pi |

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
| 同綴拒否 | eternalia.dictionary.duplicate-editor-handoff.pi/handle |
