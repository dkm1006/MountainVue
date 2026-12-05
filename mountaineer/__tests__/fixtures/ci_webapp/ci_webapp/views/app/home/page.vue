<script setup lang="ts">
import { ref } from "vue";
import { useServer, RequestValidationError } from "./.mountaineer";
import CustomComponent from "./element.vue";

const serverState = useServer();
const draft = ref("");
console.log("SERVER PAYLOAD", serverState);

async function invalidIncrement() {
  try {
    await serverState.increment_count({
      requestBody: {
        // @ts-expect-error Deliberately test the server's validation error.
        count: "invalid payload",
      },
    });
  } catch (error) {
    if (!(error instanceof RequestValidationError)) throw error;
    console.log(
      "Validation Error",
      error.body.errors?.[0]?.location,
      error.body.errors?.[0]?.message,
    );
  }
}
</script>

<template>
  <div class="p-6">
    <h1 class="text-2xl">Home — Live HMR ✓</h1>
    <p class="text-green-500">Home page</p>
    <p>
      Hello {{ serverState.client_ip }}, current count is
      {{ serverState.current_count }} {{ serverState.random_uuid }}
    </p>
    <label class="block py-4">
      HMR draft
      <input v-model="draft" class="ml-2 rounded border p-1" data-testid="fast-refresh-draft" />
    </label>
    <CustomComponent />
    <p>
      <a
        class="font-medium text-blue-500"
        :href="serverState.linkGenerator.detailController({ detail_id: '9280ca4d-e607-486a-a343-7bbaae6b5a86' })"
      >
        Detail Link
      </a>
    </p>
    <p>
      <a
        class="font-medium text-blue-500"
        :href="serverState.linkGenerator.complexController({ detail_id: '9280ca4d-e607-486a-a343-7bbaae6b5a86' })"
      >
        Test Complex Link
      </a>
    </p>
    <p>
      <a class="font-medium text-blue-500" :href="serverState.linkGenerator.streamController()">
        Stream Link
      </a>
    </p>
    <div class="flex gap-x-4">
      <button
        class="rounded-md bg-blue-500 p-2 text-white"
        @click="serverState.increment_count({ requestBody: { count: 1 } })"
      >
        Increment
      </button>
      <button class="rounded-md bg-blue-500 p-2 text-white" @click="invalidIncrement">
        Invalid Increment
      </button>
      <button
        class="rounded-md bg-blue-500 p-2 text-white"
        @click="serverState.increment_count_only({ url_param: 5, requestBody: { count: -1 } })"
      >
        Decrement with sideeffect masking
      </button>
    </div>
  </div>
</template>
