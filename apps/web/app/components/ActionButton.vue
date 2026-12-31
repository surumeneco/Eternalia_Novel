<script setup lang="ts">
import { NuxtLink } from '#components';
import type { RouteLocationRaw } from 'vue-router';

// Keep the native element's keyboard, form and navigation behaviour.
const props = withDefaults(defineProps<{
  variant?: 'solid' | 'outline';
  tone?: 'accent' | 'neutral' | 'danger' | 'bright';
  icon?: boolean;
  to?: RouteLocationRaw;
  href?: string;
  type?: 'button' | 'submit' | 'reset';
}>(), {variant:'outline', type:'button'});
const control=ref<HTMLButtonElement | HTMLAnchorElement | InstanceType<typeof NuxtLink> | null>(null);
const element=computed<HTMLElement | null>(() => {
  const target=control.value;
  if(!target)return null;
  return target instanceof HTMLElement ? target : target.$el;
});
defineExpose({element, focus:(options?:FocusOptions)=>element.value?.focus(options)});
const attrs=computed(()=>props.to!==undefined?{to:props.to}:props.href!==undefined?{href:props.href}:{type:props.type});
</script>

<template>
  <component :is="to!==undefined ? NuxtLink : href!==undefined ? 'a' : 'button'"
    ref="control" v-bind="attrs" class="inline-action"
    :class="{'action-primary': variant==='solid', 'action-accent': tone==='accent',
      'action-danger': tone==='danger', 'action-bright': tone==='bright',
      'action-neutral': tone==='neutral', 'action-icon':icon}"><slot /></component>
</template>
