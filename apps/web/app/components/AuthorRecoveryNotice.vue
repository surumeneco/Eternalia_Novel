<script setup lang="ts">
import type { Ref } from 'vue';
defineProps<{recovery:{available:Ref<boolean>;failed:Ref<boolean>;restore:()=>Promise<void>;discard:()=>void};disabled?:boolean}>();
const {language}=useUiLocale();
</script>
<template>
  <p v-if="recovery.failed.value" class="error-text" role="alert">
    {{ language==='en'?'Automatic backup failed. Keep this page open until you save.':'自動保存できません。保存するまでこの画面を開いたままにしてください。' }}
  </p>
  <div v-if="recovery.available.value" class="note" role="status">
    {{ language==='en'?'Unsaved input is available. Check the latest version before saving.':'自動保存した入力があります。復元後は最新の内容を確認してから保存してください。' }}
    <button type="button" class="inline-action action-primary" :disabled="disabled" @click="recovery.restore()">{{ language==='en'?'Restore input':'入力を復元' }}</button>
    <button type="button" class="inline-action" :disabled="disabled" @click="recovery.discard()">{{ language==='en'?'Discard backup':'自動保存分を破棄' }}</button>
  </div>
</template>
