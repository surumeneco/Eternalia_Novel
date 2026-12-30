<script setup lang="ts">
import type { ReaderKind } from '~/types/reader';
import { adminCreatePath } from '~/utils/admin-node-route';

const props = defineProps<{
  kind: ReaderKind;
  label: string;
  parentId?: string | null;
  seriesId?: string | null;
}>();

const {data:session}=useNuxtData<{authenticated:boolean}>('eternalia-author-menu-auth');
const clientReady=ref(false);
onMounted(()=>{clientReady.value=true;});
const isAuthor=computed(()=>clientReady.value&&session.value?.authenticated===true);

const destination = computed(() => props.kind==='series' ? adminCreatePath(null,'series',null) :
  props.seriesId&&props.parentId ? adminCreatePath(props.seriesId,props.kind,props.parentId) : null);
const { remember }=useEditorReturn();
</script>

<template>
  <NuxtLink v-if="isAuthor && destination" :to="destination" @click="remember(destination)" class="author-create-link inline-action action-primary action-icon"
    :aria-label="props.label" :title="props.label"><i class="bi bi-plus-square" aria-hidden="true" /></NuxtLink>
</template>
