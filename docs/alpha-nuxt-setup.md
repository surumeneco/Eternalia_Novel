# α採用構成のローカル起動（Nuxt 4 / NestJS / PostgreSQL）

**対象ブランチ**: 現在の `develop`。Node.js 22以上、Docker/Compose、npmを利用します。既存のクローンで `git switch develop` → `git pull --ff-only origin develop` を実行し、実際の受入/調査時は取得したcommit SHAを記録したうえでリポジトリのルートから操作してください。

## 1. 依存と環境変数

```bash
npm ci
# 初回だけ。既存の .env は上書きしない。
[ -f .env ] || cp .env.example .env
```

Windows PowerShellではコピーを `if (-not (Test-Path .env)) { Copy-Item .env.example .env }` に置き換えます。以下をローカルの `.env` で設定してください。

- `POSTGRES_PASSWORD` を強いローカルパスワードに変更し、同じパスワードを `DATABASE_URL` に反映。URL中に予約文字がある場合はURLエンコード。
- `APP_ORIGIN=http://localhost:3000`（ブラウザでも必ず同じ `localhost` 名を使用）。
- Discord Developer Portalで作成したアプリの `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET`。
- `DISCORD_AUTHOR_USER_ID` に**唯一許可する作者のDiscordユーザーID**。
- DiscordのOAuth2 Redirect URLを `http://localhost:3000/api/auth/discord/callback` に正確に登録。

`.env` は `.gitignore` 対象です。実際のクライアントシークレットをチャット、Issue、Gitへ貼らないでください。Discord OAuth2を設定しなくても匿名読者は確認できますが、作者APIは使用できません。

## 2. データベース

**実行前に、移行とAPIの接続先を同じ空の検証専用DBにそろえてください。** シェルに設定済みの `DATABASE_URL` はルートの `.env` より優先されます。各ターミナルで `node -p "Object.hasOwn(process.env, 'DATABASE_URL')"` を使うと、値を表示せず設定の有無を確認できます。運用・執筆用のDBでは実行しません。

```bash
docker compose up -d --wait database
npm run db:migrate
```

`npm run db:migrate` は未適用のSQLを順に実行します。移行後、検証用のDBで次の照会を行い、末尾5件を新しい順に確認してください。

```sql
SELECT filename FROM schema_migrations ORDER BY filename DESC LIMIT 5;
```

| 移行 | 確認する内容 |
| --- | --- |
| `016_tag_purpose_guard.sql` | 新規・更新には用途が必須。旧015適用済みの場合も割当済みの用途を保持し、補助列を除く |
| `015_tag_purposes.sql` | 同一シリーズ・同一用途での同名を禁止し、別用途では許可する |
| `014_author_editions.sql` | 現行版と予約版の時刻別読取り、メモとマスタの可変長入力、区分内の名称の重複防止 |
| `013_series_tag_name.sql` | シリーズ内のタグ名を一意にした段階。015で用途別に変更 |
| `012_optional_tag_group.sql` | 旧グループを任意にした段階。015で用途に変更 |

通常の検証データは作者画面で作成します。移行015の検証に限り、014まで適用した別の検証専用DBにテスト用のタグと関連を用意してから015・016を適用します。同じシリーズ内で前後の空白を除いた名前が重なると、015は全体をロールバックします。名前や参照を自動で統合しません。既存タグは一律で用途未設定となり、関連は保持されます。[MAN-19](alpha-manual-acceptance.md)に従い、タグマスタで用途を割り当ててください。実データは使いません。

Dockerの `pgdata` は再起動後も残ります。別の検証に使ったデータと混ざる場合は新しい空のDBを使い、移行記録の書き換えやボリュームの削除は行いません。

### OAuth開始時に `relation "oauth_states" does not exist` が出る場合

このエラー（PostgreSQL 42P01）は、OAuth開始処理が接続したDB/schemaから `oauth_states` を解決できないことを示します。DiscordのシークレットやコールバックURLの誤りとは別の段階です。`002_auth.sql` が同テーブルと `author_sessions` を作成します。

1. APIを停止し、ルートの `.env` に設定した `DATABASE_URL` が意図した検証DBを指していることを確認。APIを別の環境変数で起動していないかも確認する。シークレットは表示・共有しない。
2. 上記の `npm run db:migrate` を実行し、各migrationのApplied/Skippedを確認する。既に適用したmigrationは再実行されない。
3. 同じCompose DBを使っている場合に限り、次の読取り専用照会を実行する。外部PostgreSQLを使用している場合は、その接続先で同じSQLを実行する。

Windows PowerShell・POSIXシェルのいずれでも、まず `docker compose exec database sh` でコンテナ内シェルを開き、次のコマンドを実行する。

```sh
psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT current_database(), current_schema(), to_regclass('oauth_states'), to_regclass('author_sessions'), to_regclass('schema_migrations');"
psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT filename FROM schema_migrations ORDER BY filename;"
```

両認証テーブルが解決され、migration記録に `002_auth.sql` があることを確認する。記録だけが存在してテーブルが欠落する場合は、DB/schemaの取り違えまたはschema driftとして切り分け、バックアップを確保するまでmigration台帳の削除・DBリセット・手動DDLを行わない。

## 3. ドメインとサーバー

```bash
npm run build:contracts
npm run dev:api
```

このターミナルを開いたままにし、別ターミナルで以下を実行します。

```bash
npm run dev:web
```

APIのデフォルトは `127.0.0.1:3001`、Nuxtは `localhost:3000`。Nuxtサーバーからのみ `NUXT_API_INTERNAL_URL` を使用して内部APIをプロキシします。

- 読者: `http://localhost:3000/`（ホーム・4領域・シリーズ・項目）
- 作者: `http://localhost:3000/login`（Discordログイン） → `http://localhost:3000/admin`（管理ホーム）
- ヘルスチェック: `http://localhost:3000/api/health`

DBは初期状態では空です。作者画面でシリーズを作成し、下書きを保存し、**明示的な公開版反映**を行ってください。シリーズの各祖先も公開されて初めて子の章や設定が匿名読者に見えます。

## 4. 検証の境界

`npm run test:alpha` は旧プレビューと純粋ドメインの探索的テスト。`npm run test:db` は**PostgreSQL起動・migration・APIビルドが完了した状態**で実行してください。CIはそれらをPostgreSQL 17の一時コンテナで検査します。

### HTTP/SSR統合試験（データを投入するため、空の検証専用DBだけで実施）

CIは一時PostgreSQLに対し、NestJSとNuxtの実HTTP、公開・非公開、4領域の作者作成→保存→公開、公開稿/下書き分離、作者以外の拒否、ログアウト後の失効を検証します。このHTTP/SSR試験と、後述のChromiumブラウザ操作試験は別の試験群です。実Discord OAuth2ログインの試験ではありません。

ローカルでも試す場合は、既存の作品・作者セッションが一切入っていない、**破棄可能な専用DB**に `DATABASE_URL` を向け、`npm run build` と `npm run db:migrate` の後に実行してください。試験はDBに架空の作品とランダムな一時作者セッションを投入します。空でないDBへのシードは拒否します。

```bash
HTTP_ACCEPTANCE_DISPOSABLE_DB=1 NODE_ENV=test node --env-file-if-exists=.env scripts/check-http-acceptance.mjs
```

PowerShellでは実行前に `$env:HTTP_ACCEPTANCE_DISPOSABLE_DB='1'` と `$env:NODE_ENV='test'` を設定してください。実運用DBや普段の執筆DBには決して実行しないでください。

### 実ChromiumブラウザE2E（追加）

GitHub Actionsの `http-ssr-acceptance` ジョブはUbuntu 24.04上でPlaywright 1.56.1/Chromiumを導入し、実Nuxt画面のスマートフォン幅閲覧・ページ送り、4領域の詳細表示、合成作者セッションでのシリーズ作成→下書き→明示公開、作者用メモ/並べ替え/公開管理の表示、ルビ選択範囲、未保存変更の遷移確認を実行します（`apps/web/browser-acceptance/browser-acceptance.test.mjs`）。Discordの実OAuth2ログインと本人/別人の手動試験、実IME変換は**含みません**。

ローカルでブラウザE2Eを追加実行する場合は、前節の**空の破棄可能なDB**とマイグレーション完了を前提として、Playwright 1.56.1 と対応Chromiumを用意し、`HTTP_BROWSER_ACCEPTANCE=1` を加えて同じスクリプトを起動します。PlaywrightはCI専用のためアプリ本体の依存には含めていません。

```bash
npm install --no-save --package-lock=false playwright@1.56.1
npx playwright install chromium
HTTP_ACCEPTANCE_DISPOSABLE_DB=1 HTTP_BROWSER_ACCEPTANCE=1 NODE_ENV=test node --env-file-if-exists=.env scripts/check-http-acceptance.mjs
```

PowerShellでは最後の実行前に `$env:HTTP_ACCEPTANCE_DISPOSABLE_DB='1'`、`$env:HTTP_BROWSER_ACCEPTANCE='1'`、`$env:NODE_ENV='test'` を設定します。Nuxtの `stories/tips/dictionaries/timeline` と `studio` は子ルートを描画する必要があり、SSR・ブラウザ試験がその退行を検出します。

この手順は実装コードから構成したものです。ユーザー端末でのDiscord認証・ブラウザ描画、CAT-TDDの規範Gate、実ユーザー認証付き管理APIの総合受入はまだ実測していません。エラーが出た場合はCIログと環境変数の不一致を切り分けてください。

## 5. 人間による実機受入

Discord本人・非本人のOAuth2、ログアウト、実日本語IME、長文、端末幅、旧v0.3のデザイン比較は、[α版 実機受入チェックリスト](./alpha-manual-acceptance.md)に手順と記録欄を分離しました。未実施の項目をCIのGreenで代用しません。全ACの追跡状況は[AC-01〜AC-96証拠台帳](./alpha-ac-traceability.md)を参照してください。
