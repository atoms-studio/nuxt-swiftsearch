<template>
  <button data-testid="retry" type="button" @click="retry">retry</button>
</template>

<script setup lang="ts">
const { retry } = useInstantSearch();
</script>
