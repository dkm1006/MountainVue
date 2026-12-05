<script setup lang="ts">
import { ref } from "vue";
import { useServer } from "./.mountaineer";

const serverState = useServer();
const currentStream = ref("");

async function startStream() {
  const responseStream = await serverState.stream_action();
  for await (const response of responseStream) {
    currentStream.value = response.passthrough.value;
  }
}
</script>

<template>
  <div>
    <div>Current Stream: {{ currentStream }}</div>
    <div>
      <button class="rounded-md bg-blue-500 p-2 text-white" @click="startStream">
        Start Stream
      </button>
    </div>
  </div>
</template>
