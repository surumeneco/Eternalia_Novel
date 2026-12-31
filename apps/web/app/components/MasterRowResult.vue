<script lang="ts">
export type MasterResult = 'saving' | 'deleting' | 'created' | 'saved' | { error: unknown };
</script>

<script setup lang="ts">
import type { TagUsage } from '@eternalia/contracts';
import { localizeMutationError } from '~/utils/api-error-localization';

const props = defineProps<{ result?: MasterResult; dirty: boolean; conflict?: boolean; target?: string }>();
const { t, language } = useUiLocale();
const text = (ja: string, en: string) => language.value === 'en' ? en : ja;
const failure = computed(() => {
  if (typeof props.result !== 'object') return;
  const { error } = props.result;
  const data = (error as {data?: {code?:string; references?:TagUsage[]}})?.data;
  const blocked = data?.code === 'tag-rename-blocked' || data?.code === 'tag-delete-blocked';
  return {
    message: localizeMutationError(error, language.value, t, t('studioSaveError'), t('apiMutationResultUnknown')),
    blocked, references: blocked && Array.isArray(data.references) ? data.references : [],
  };
});
function source(ref: TagUsage) {
  if (ref.kind === 'memo') return text('メモ', 'Note');
  if (ref.draft && ref.published) return text('設定（下書き・公開原稿）', 'Setting (draft and published text)');
  return ref.published ? text('設定（公開原稿）', 'Setting (published text)') : text('設定（下書き）', 'Setting (draft)');
}
</script>

<template>
  <div v-if="result === 'saving' || result === 'deleting'" role="status">
    {{ result === 'saving' ? text('保存中…','Saving…') : text('削除中…','Deleting…') }}
  </div>
  <div v-else-if="conflict" class="error-text" role="alert">
    {{ target }} -
    {{ dirty
      ? text('他の画面で変更・削除されました。未保存入力を保持しています。','The saved row changed. Your edits have been kept.')
      : text('他の画面で変更・削除されたため、操作を中止しました。再読込してください。','The saved row changed. The action was cancelled. Reload to review it.') }}
  </div>
  <div v-else-if="failure" class="error-text" role="alert">
    <template v-if="failure.blocked">{{ target }} - </template>{{ failure.message }}
    <template v-if="failure.blocked">
      <ul v-if="failure.references.length">
        <li v-for="(item,index) in failure.references" :key="index">
          {{ source(item) }} - <template v-if="item.category">{{ item.category }}<i class="bi bi-chevron-right" aria-hidden="true" /></template>{{ item.title }}
        </li>
      </ul>
      {{ text('個別にタグを外すには、使用先の編集画面で解除してください。','To remove a single association, unlink the tag in that editor.') }}
    </template>
  </div>
  <p v-else-if="result === 'created' || result === 'saved'" class="status-success" role="status">
    {{ result === 'created' ? text('項目を追加しました。','Entry created.') : text('更新しました。','Updated.') }}
  </p>
  <div v-if="dirty && !conflict && result !== 'saving' && result !== 'deleting'">{{ text('未保存','Unsaved') }}</div>
</template>

<style scoped>
.error-text { text-align:start; overflow-wrap:anywhere; }
ul { padding-inline-start:1.25rem; margin-block:.25rem; }
.bi-chevron-right { margin-inline:var(--space-action-gap); }
</style>
