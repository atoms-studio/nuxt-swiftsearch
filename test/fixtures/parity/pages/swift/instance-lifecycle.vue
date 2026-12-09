<template>
  <div data-testid="lifecycle-page">
    <button data-testid="remount" type="button" @click="generation++">remount</button>
    <span data-testid="generation">{{ generation }}</span>
    <Suspense>
      <LifecycleInstance :key="generation" />
    </Suspense>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";

const generation = ref(0);
</script>
