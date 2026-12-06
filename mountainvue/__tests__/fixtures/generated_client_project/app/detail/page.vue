<script setup lang="ts">
import { useServer } from "./.mountainvue";

const serverState = useServer();
</script>

<template>
  <div>{{ serverState.item_id }}</div>
</template>
