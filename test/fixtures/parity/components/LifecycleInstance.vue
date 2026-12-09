<template>
  <AisInstantSearch
    :configuration="configuration"
    instance-key="lifecycle-shared"
    :widgets="widgets"
  >
    <AisRefinementList attribute="brand" />
    <div data-testid="hits">
      <AisHits />
    </div>
  </AisInstantSearch>
</template>

<script setup lang="ts">
import { algoliasearch } from "algoliasearch";

const searchClient = algoliasearch("latency", "6be0576ff61c053d5f9a3225e2a90f76");

const widgets = [
  useAisConfigure({ searchParameters: { hitsPerPage: 5 } }),
  useAisRefinementList({ attribute: "brand" }),
  useAisHits({}),
];

const configuration = {
  indexName: "instant_search",
  searchClient,
};
</script>
