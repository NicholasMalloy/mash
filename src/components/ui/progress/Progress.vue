<script setup lang="ts">
import { cn } from '@/lib/utils'

const props = withDefaults(
  defineProps<{
    class?: string
    modelValue?: number
    max?: number
  }>(),
  {
    modelValue: 0,
    max: 100,
    class: '',
  },
)

const pct = () =>
  Math.min(100, Math.max(0, (props.modelValue / props.max) * 100))
</script>

<template>
  <div
    role="progressbar"
    :aria-valuenow="modelValue"
    :aria-valuemin="0"
    :aria-valuemax="max"
    :class="cn('relative h-2 w-full overflow-hidden rounded-full bg-secondary', props.class)"
  >
    <div
      class="h-full bg-primary transition-[width] duration-500 ease-out"
      :style="{ width: `${pct()}%` }"
    />
  </div>
</template>
