<script setup lang="ts">
import { useServer } from "./.mountaineer";

const serverState = useServer();
</script>

<template>
  <div class="p-6">
    <h1>Layout State: {{ serverState.layout_value }} : {{ serverState.layout_arg }}</h1>
    <div><slot /></div>
    <div>
      <button
        class="rounded-md bg-indigo-500 p-2 text-white"
        @click="serverState.increment_layout_value()"
      >
        Layout increment
      </button>
    </div>
  </div>
</template>
