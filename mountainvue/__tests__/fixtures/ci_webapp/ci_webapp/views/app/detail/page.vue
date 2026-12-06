<script setup lang="ts">
import { useServer } from "./.mountainvue";

const serverState = useServer();
</script>

<template>
  <div class="p-6">
    <h1 class="text-2xl">Server72</h1>
    <pre>{{ JSON.stringify(serverState, null, 2) }}</pre>
    <a class="font-medium text-blue-500" :href="serverState.linkGenerator.homeController()">
      Go Home
    </a>
  </div>
</template>
