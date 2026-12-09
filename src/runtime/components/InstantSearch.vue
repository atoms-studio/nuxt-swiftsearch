<template>
  <div class="ais-InstantSearch">
    <slot />
  </div>
</template>

<script setup lang="ts">
import type {
  IndexWidget,
  InstantSearchOptions,
  Widget,
  InstantSearch,
  Middleware,
} from "instantsearch.js";
import { useInstantSearch } from "../composables/useInstantSearch";
import { shallowRef, provide, toRefs, watch, onBeforeUnmount } from "vue";
import instantsearch from "instantsearch.js/es";
import type { Ref } from "vue";

const props = defineProps<{
  configuration: InstantSearchOptions;
  widgets?: Array<Widget | IndexWidget>;
  instanceKey?: string;
  middlewares?: Middleware[];
}>();

const { widgets: widgetsRef, middlewares } = toRefs(props);
const instanceKey = props.instanceKey ?? "";

const searchInstance: Ref<InstantSearch> = shallowRef(instantsearch(props.configuration));

provide<Ref<InstantSearch>>("searchInstance", searchInstance);
provide<string>("instanceKey", instanceKey);

const { setup } = useInstantSearch(searchInstance);
await setup(props.widgets ?? [], props.instanceKey);

watch(widgetsRef, async () => {
  await setup(props.widgets ?? [], props.instanceKey);
});

// watching middlewares
watch(
  middlewares,
  (next, prev) => {
    (prev || [])
      .filter((middleware) => (next || []).indexOf(middleware) === -1)
      .forEach((middlewareToRemove) => {
        searchInstance.value.unuse(middlewareToRemove);
      });

    (next || [])
      .filter((middleware) => (prev || []).indexOf(middleware) === -1)
      .forEach((middlewareToAdd) => {
        searchInstance.value.use(middlewareToAdd);
      });
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (searchInstance.value?.started) {
    searchInstance.value.dispose();
  }
});
</script>

<style scoped></style>
