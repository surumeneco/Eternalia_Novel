# 旧未所属タグ・メモの読取り専用調査（CM-02/12・300 §2）

対象は migration 008 適用済みDBの `series_id IS NULL` の既存レコード。実データの移行・削除・所属決定を行うスクリプトではない。公開フラグや論理削除で除外せず、下書きと保持される公開版を別々に照会する。公開版では公開時親を辿る。本文・メモ名・タグ名・認証情報は出力しない。

リポジトリのルートで対象DBが既存執筆DBであること、migration 008 適用済みであることを確認し、実行する（外部DBを採用している場合はそのDBに読取り専用ロールで接続する）。ComposeでWindows PowerShellの場合：

```powershell
Get-Content -Raw -Encoding UTF8 Lifecycle/Works/InProgress/eternalia.author.legacy-catalog-audit/audit.sql | docker compose exec -T database sh -c 'psql -X -q --csv -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SET default_transaction_read_only = on" -f -'
```

| section | 意味 |
|---|---|
| legacy-tag | 未所属タグ本体。参照がなくても1行 |
| legacy-memo | 未所属メモ本体。論理削除済みも含む |
| tip-draft / tip-published | 未所属タグの下書き／保持公開版での参照 |
| memo-tag | 未所属メモの全タグ参照、または所属済みメモから未所属タグへの参照 |

`source_series_id` は参照元レコードの確認できる所属（空欄は不明）。`source_deleted` と `series_deleted` は論理削除の有無。`tag_found=false` はタグ参照先が存在しない場合。`tag_series_id` は実際のタグ所属。複数シリーズ・参照なし・未所属メモのタグ・削除済み参照を根拠に自動割当しない。単一シリーズからの参照も所属判断のための証拠に留める。CSVは作者がローカルで保管し、必要なIDと件数だけ共有する。

実DBの結果が得られるまで移行方針を確定せず、公開版のタグ名スナップショット・安定ID・論理削除履歴を維持する。データ変更は別Work。既存DBに合成フィクスチャを投入してはならない。`verify-audit.py` は**空の隔離DB専用**の調査再現手順である。
