<template>
  <div data-testid="error-recovery-page">
    <button data-testid="arm-failure" type="button" @click="armed = true">arm failure</button>
    <AisInstantSearch :configuration="configuration" instance-key="error-recovery">
      <AisConfigure :search-parameters="{ hitsPerPage: 5 }" />
      <AisRefinementList attribute="brand" />
      <RetryButton />
      <AisStateResults v-slot="{ status, error }">
        <div data-testid="status">{{ status }}</div>
        <div data-testid="error">{{ error?.message ?? "" }}</div>
      </AisStateResults>
      <div data-testid="hits">
        <AisHits />
      </div>
    </AisInstantSearch>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { algoliasearch } from "algoliasearch";

const armed = ref(false);

const baseClient = algoliasearch("latency", "6be0576ff61c053d5f9a3225e2a90f76");

const searchClient = {
  ...baseClient,
  search(requests: Parameters<typeof baseClient.search>[0]) {
    if (armed.value) {
      armed.value = false;
      return Promise.reject(new Error("simulated search failure"));
    }
    return baseClient.search(requests);
  },
};

const configuration = {
  indexName: "instant_search",
  searchClient,
};
</script>
