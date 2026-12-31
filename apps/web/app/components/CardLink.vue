<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';
import { useId } from 'vue';
const props = defineProps<{ to: RouteLocationRaw; title: string; description?: string }>();
const titleId = useId();
const descriptionId = useId();
</script>

<template>
  <NuxtLink :to="props.to" class="card-link" :aria-labelledby="titleId"
    :aria-describedby="props.description ? descriptionId : undefined">
    <span class="card-link-copy">
      <span :id="titleId" class="card-link-title">{{ props.title }}</span>
      <slot name="context" />
      <span v-if="props.description" :id="descriptionId" class="card-link-summary">{{ props.description }}</span>
      <slot />
    </span>
    <i class="bi bi-arrow-right-circle" aria-hidden="true" />
  </NuxtLink>
</template>

<style scoped>
/* A single native link is the visual surface, including its padding. The
 * legacy CardButton's arrow and brand roles are retained, not its moving padding. */
a.card-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-card-gap);
  width: 100%;
  height: 100%;
  min-height: 48px;
  padding: var(--space-card-padding) calc(var(--space-card-padding) / 2);
  border: 1px solid var(--color-border-base);
  border-radius: var(--radius-input);
  background: var(--color-background-soft);
  color: var(--color-text-link);
  text-decoration: none;
  overflow-wrap: anywhere;
}
.card-link-copy { display: block; min-width: 0; }
.card-link-title { display: block; font-weight: 650; }
.card-link-summary { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:3; line-clamp:3; overflow:hidden; margin-top: .5rem; color: var(--color-text-note); white-space: pre-wrap; }
.bi { flex: none; font-size: var(--font-size-l); }
a.card-link:visited { color: var(--color-text-link); }
a.card-link:hover, a.card-link:focus-visible { background: var(--color-background-input); }
a.card-link:hover .card-link-title, a.card-link:focus-visible .card-link-title { text-decoration: underline; }
a.card-link:active { background: var(--color-background-bold); }
</style>
