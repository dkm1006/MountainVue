<script setup lang="ts">
import { useServer } from "./.mountaineer";

const serverState = useServer();
</script>

<template>
  <div>{{ serverState.current_count }}</div>
</template>
