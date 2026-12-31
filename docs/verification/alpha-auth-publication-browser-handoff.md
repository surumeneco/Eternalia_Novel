# Eternalia α版：作者認証・公開境界のブラウザ受入

**状態：実Discordアカウントによる受入は未実行。** 旧TaskQueue `TASK-20261101-008` と PR #7 は手順の歴史的出典であり、現行の作業指示・テストブランチではない。**対象は最新の `develop` を隔離環境に配備した実際のSHA**。受入条件の正本はDriveの [100_機能仕様.md](https://drive.google.com/file/d/1LqX-Noytb_oWymIrpO01eO5PvThGlVGx/view) と [400_受入検証計画.md](https://drive.google.com/file/d/14no6MWmkFuyWYPVS6QdcRmbLbrUBbOpc/view)、具体的な人間の操作・記録先は [MAN台帳](../alpha-manual-acceptance.md)。`docs/cat/drafts/anonymous-author-route-protection.md`、`studio-scheduled-publication.md`、`publication-shared-visibility-gate.md` はDraftであり、合成sessionのAPIテストも実Discord OAuth2/PKCE・ブラウザ認証の合格証拠ではない。

## 実行環境と主体

- 隔離したNuxt/Nest/PostgreSQL検証環境と固定commit/DB migrationを用意し、使い捨ての**作者アカウント・別人アカウント・未認証context**を独立させる。Discord OAuth2/PKCEは許可されたテスト用OAuth設定で実施し、token/cookie/PKCE verifierをログやGitに保存しない。
- 各Playwright contextのcookie・storageを分離し、HTTPリクエストとDB before/afterを対応付ける。匿名検証に作者sessionを流用しない。公開APIのレスポンス本文とHTML初期状態も確認する。
- 公開済み親/子、非公開祖先、未来公開、未公開draft、改訂競合のfixtureを用意する。既存のユーザーデータを改変しない。

## 受入マトリクス

| ID / Draft | 操作 | 合格条件 |
| --- | --- | --- |
| AUTH-REAL-01 / ANON-AUTH-01,02 | Cookieなしで `/admin/series/{id}/edit`、`/admin/series/{id}/memos`、`/admin/series`、`/admin/series/{id}/stories/chapters`、`/admin/series/{id}/publication` を開く | 非公開本文・作者メモ・編集可能UIをDOM/HTML/初期stateへ露出しない。ログイン案内は許可 |
| 旧並べ替え経路 | 作者と匿名で `/admin/series/order`、`/admin/series/{id}/order/{kind}/{parentId}` を直接開く | 専用画面や並べ替え操作を表示しない |
| 一覧の並べ替え | 作者で章を同じ部の一部、0件、全件の順に絞り込み、条件解除後に移動・取消・反映・再読込する | 一部表示の組は移動不可。0件では操作なし。全件で先頭の上・末尾の下が無効。取消時は未変更で、反映時に対象の公開順だけが変わり本文と他の部は不変 |
| AUTH-REAL-02 / ANON-AUTH-03 | 未認証contextから保護管理APIを読み書きする | HTTP 401、DB・公開状態・作者メモ不変 |
| AUTH-REAL-03 / ANON-AUTH-04 | 匿名で公開済みの物語・設定・辞書・年代記を読む | 公開四領域を読める一方、非公開祖先・未公開draftはレスポンスに含まれない |
| AUTH-REAL-04 / author ownership | 実Discordログインした作者と別人が同じ編集対象を開き、更新を試みる | 作者のみ編集可能。非本人の更新は拒否され、DBの版・本文・公開状態を変えない |
| AUTH-REAL-05 / revision conflict | 作者が同じ版から2contextで編集し、先に一方を保存する | 後続のstale更新はHTTP 409で拒否し、先行保存を上書きしない |
| AUTH-REAL-06 / scheduled publication | 公開済み作品の開始日時を十分先の未来へ設定し、その後解除する | 匿名には未来公開が不可視。解除後は公開済みsnapshotのみ再表示され、draftは露出しない |
| AUTH-REAL-07 / ancestor visibility | 親を非公開/未来公開にして子の直接URL・検索・一覧を参照する | 子の公開状態だけで祖先の非公開条件を迂回できない |
| AUTH-REAL-08 / AUTH-MEDIA-09,10,11,12 | 作者sessionと正しいOriginでJSON変更を実行し、同じpayloadをcomma混在Content-Typeまたは不一致Originで送信する | 正規の単一JSONだけ変更可能。曖昧なmedia typeや不一致Originは拒否し、DB本文・版・公開状態を変更しない |
| AUTH-REAL-09 / AUTH-ORIGIN-01,02,03,04 | 隔離環境のAPP_ORIGINをcanonical HTTP(S) origin、path付き、query付き、userinfo付き、末尾slash付きへ切替えて認証入口を起動する | canonical origin以外は作者認証構成として受理せず、部分正規化で誤ったOAuth redirect/Originを許可しない。必須設定欠損も拒否 |
| AUTH-REAL-10 / AC-18,23 | 作者ログイン後にログアウトし、ブラウザ戻る・再読込・保護API呼出しを試す。別contextの状態は保持する | 失効したsessionで編集/非公開データを再取得できず、DB不変。履歴・初期HTML・クライアントキャッシュに秘匿本文を再表示しない |

## 記録・未検証境界

各ケースを **not-run / pass / fail / blocked** とし、PR HEAD、Nuxt/Nest/DB版、fixture識別子、Playwright実行ID、HTTP status、DOM/JSONの秘匿検査、DB before/afterを記録する。AUTH-REAL-08/09は隔離したreverse proxyとOAuth設定で実施し、認証コード・cookie・secret・実Origin設定値を公開ログへ記録しない。認証secretや私的本文は証拠に含めない。

上記の旧Draftは当時の候補であり、後続のConfirmed Workや合成セッションによる実HTTP/Chromiumの検証結果とは区別する。正式Gateの最新判定は410のW07、実Discord/非本人の実機受入はMAN台帳を参照する。公開日時の入力はJST・秒00、保存と比較はUTC、開始日時到達（等号含む）で公開可能、非公開祖先と公開版なしを優先する。AUTH-REAL-06の十分未来の日時は実操作の再現性のためで、秒精度・時刻境界の自動試験はAC-54/69/70の証拠を参照する。**本書の作成は受入テストの合格ではない。**
