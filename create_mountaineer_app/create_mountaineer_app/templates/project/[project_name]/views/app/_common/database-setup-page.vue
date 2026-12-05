{% raw %}
<script setup lang="ts">
import FieldGuideLayout from "./field-guide-layout.vue";

defineProps<{ createdbCommand: string }>();
</script>

<template>
  <FieldGuideLayout>
    <main class="fg-hero-main">
      <div class="fg-eyebrow fg-rise" style="animation-delay: 0.05s">
        <span class="fg-dot" />
        <span>One-time setup</span>
      </div>

      <h1 class="fg-display fg-rise" style="animation-delay: 0.1s; font-size: clamp(44px, 7vw, 80px)">
        Set up your
        <br />
        <span class="fg-pine">database.</span>
      </h1>

      <p class="fg-lede fg-rise" style="animation-delay: 0.24s">
        Your Postgres schema isn&apos;t built yet. Run one command to create
        the tables from your Iceaxe models. Then refresh this page.
      </p>

      <div class="fg-rise" style="animation-delay: 0.32s; margin-top: 32px; max-width: 640px">
        <span class="fg-tag">Terminal</span>
        <div class="fg-terminal">
          <span class="fg-prompt">$ </span>
          {{ createdbCommand }}
        </div>
      </div>

      <p class="fg-rise" style="animation-delay: 0.4s; margin-top: 18px; font-size: 13px; color: var(--muted)">
        Postgres not running? Start it first, then re-run the command.
      </p>
    </main>

    <div class="fg-rule" />
    <footer class="fg-foot">
      <span class="fg-foot-l">
        <code>createdb</code> reads your Iceaxe models
      </span>
      <span class="fg-foot-r">37.9235° N · 122.5965° W</span>
    </footer>
  </FieldGuideLayout>
</template>
{% endraw %}
