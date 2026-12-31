<script setup lang="ts">
import type { ReaderKind } from '~/types/reader';
import { adminGridPath, adminKindLabel } from '~/utils/admin-node-route';

const props=defineProps<{seriesId:string;kind:ReaderKind}>();
const {t}=useUiLocale();
const route=useRoute();
function tabLabel(tab:ReaderKind){
  if(tab==='tipSection'&&route.query.tip!==undefined&&route.path===adminGridPath(props.seriesId,tab)){
    return t('tipSections')+' ('+t('studioFilterAll')+')';
  }
  return t(adminKindLabel[tab]);
}
const area=computed(()=>{
  // Sections are normally reached in the setting editor. Keep the current
  // type visible when an existing bookmark opens a section directly.
  const groups:Array<{label:string;kinds:ReaderKind[]}>= [
    {label:t('stories'),kinds:['volume','part','chapter']},
    {label:t('tips'),kinds:props.kind==='tipSection'?['category','tip','tipSection']:['category','tip']},
    {label:t('dictionaries'),kinds:['language','word','grammar']},
    {label:t('timeline'),kinds:['periodization','event']},
  ];
  return groups.find(group=>group.kinds.includes(props.kind));
});
</script>

<template>
  <nav v-if="area" class="kind-navigation" :aria-label="area.label">
    <ActionButton v-for="tab in area.kinds" :key="tab" :to="adminGridPath(seriesId,tab)"
      :aria-current="tab===kind?'page':undefined">{{ tabLabel(tab) }}</ActionButton>
  </nav>
</template>

<style scoped>
.kind-navigation { display:flex; flex-wrap:wrap; gap:var(--space-action-gap); margin-block:1rem; }
.kind-navigation [aria-current="page"] { box-shadow:inset 0 -4px var(--color-concept-main); }
</style>
