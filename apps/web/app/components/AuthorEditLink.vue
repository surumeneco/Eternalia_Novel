<script setup lang="ts">
const { t } = useUiLocale();
import type { ReaderKind } from '~/types/reader';
const props = defineProps<{ title: string; itemId: string; itemKind:ReaderKind; seriesId?:string; parentId?:string|null }>();
import { adminEditPath } from '~/utils/admin-node-route';
const destination=computed(()=>props.itemKind==='series' ? adminEditPath(props.itemId,'series',props.itemId) :
  props.seriesId && (props.itemKind!=='tipSection'||props.parentId) ? adminEditPath(props.seriesId,props.itemKind,props.itemId,props.parentId) : null);
const label=computed(()=>props.title+' - '+t('readerAuthorEdit'));
const {data:session}=useNuxtData<{authenticated:boolean}>('eternalia-author-menu-auth');
const clientReady=ref(false);
onMounted(()=>{clientReady.value=true;});
const isAuthor=computed(()=>clientReady.value&&session.value?.authenticated===true);
const { remember }=useEditorReturn();
</script>

<template>
  <ActionButton v-if="isAuthor && destination" :to="destination" @click="remember(destination)" tone="accent" icon class="author-edit-link" :title="label" :aria-label="label">
    <i class="bi bi-pencil-square" aria-hidden="true" />
  </ActionButton>
</template>
