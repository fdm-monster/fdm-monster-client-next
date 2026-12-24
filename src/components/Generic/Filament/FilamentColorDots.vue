<template>
  <div
    v-if="colors?.length"
    class="d-inline-flex flex-wrap align-center ga-1"
    data-testid="filament-color-dots"
  >
    <v-tooltip
      v-for="(color, idx) in colors"
      :key="idx"
      :text="color"
      location="top"
    >
      <template #activator="{ props }">
        <span
          v-bind="props"
          class="filament-color-dot"
          :style="{ backgroundColor: color }"
          :aria-label="color"
        />
      </template>
    </v-tooltip>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  colors?: string[] | null
}>()
</script>

<style scoped>
.filament-color-dot {
  display: inline-block;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1px solid rgba(var(--v-border-color), 0.6);
}
</style>
