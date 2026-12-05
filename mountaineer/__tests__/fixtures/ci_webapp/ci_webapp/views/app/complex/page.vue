<script setup lang="ts">
import { computed } from "vue";
import { useServer } from "./.mountaineer";

function isPrime(num: number) {
  if (num <= 1) return false;
  if (num === 2) return true;

  const limit = Math.sqrt(num);
  for (let divisor = 2; divisor <= limit; divisor++) {
    if (num % divisor === 0) {
      return false;
    }
  }

  return true;
}

function findPrimes(end = 5000) {
  const primes: number[] = [];
  for (let current = 2; current <= end; current++) {
    if (isPrime(current)) {
      primes.push(current);
    }
  }
  return primes;
}

const serverState = useServer();

const counts = computed(() => {
  if (serverState.throw_client_error) {
    throw new Error("Example client error");
  }

  // Simulate an expensive render to exercise the SSR timeout.
  const results: number[] = [];
  for (let i = 0; i < serverState.delay_loops; i++) {
    results.push(findPrimes(10000000).length);
  }
  return results;
});
</script>

<template>
  <div class="p-6">
    <h1 class="text-2xl">Server</h1>
    <p>Ran with delay: {{ serverState.delay_loops }}</p>
    <p>Throw client error: {{ serverState.throw_client_error }}</p>
    <div>
      Delay Loop Calculations:
      <ul>
        <li v-for="(count, i) in counts" :key="i">- {{ count }}</li>
      </ul>
      {{ serverState.random_uuid }}
    </div>
    <p>
      <a
        class="font-medium text-blue-500"
        :href="serverState.linkGenerator.complexController({ detail_id: '9280ca4d-e607-486a-a343-7bbaae6b5a86', delay_loops: 4 })"
      >
        Test SSR Timeout (Wait ~5s)
      </a>
    </p>
    <p>
      <a
        class="font-medium text-blue-500"
        :href="serverState.linkGenerator.complexController({ detail_id: '9280ca4d-e607-486a-a343-7bbaae6b5a86', throw_client_error: true })"
      >
        Test SSR Exception
      </a>
    </p>
    <p>
      <a class="font-medium text-blue-500" :href="serverState.linkGenerator.homeController()">
        Go Home
      </a>
    </p>
  </div>
</template>
