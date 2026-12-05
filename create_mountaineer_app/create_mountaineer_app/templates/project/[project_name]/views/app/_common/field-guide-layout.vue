<script setup lang="ts">
import { onMounted, ref } from "vue";

const { homeHref = "/" } = defineProps<{ homeHref?: string }>();
const DOCS_URL = "https://github.com/piercefreeman/mountaineer#readme";
const GITHUB_URL = "https://github.com/piercefreeman/mountaineer";
const STORAGE_KEY = "mtn-theme";

type Theme = "light" | "dark";
const theme = ref<Theme | null>(null);

function applyTheme(next: Theme) {
  document.documentElement.classList.remove("light", "dark");
  document.documentElement.classList.add(next);
  theme.value = next;
}

onMounted(() => {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") {
    applyTheme(stored);
  } else {
    // Let the CSS follow the system preference until the user picks a theme.
    theme.value = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
});

function toggleTheme() {
  const next = theme.value === "dark" ? "light" : "dark";
  applyTheme(next);
  window.localStorage.setItem(STORAGE_KEY, next);
}
</script>

<template>
  <div class="fg-bg" aria-hidden="true" />
  <div class="fg-wrap">
    <header class="fg-mast">
      <a class="fg-brand" :href="homeHref">
        <span class="fg-glyph">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M2 20h20L14.7 6.5l-3.1 5.4-2.3-3.4L2 20Z" fill="var(--pine)" />
            <path d="M11.6 11.9 14.7 6.5l2.6 4.8-3 .7-2.7-.1Z" fill="var(--paper)" opacity="0.9" />
          </svg>
        </span>
        <span>
          <p class="fg-name">Mountaineer</p>
          <span class="fg-sub">Typed from top to bottom</span>
        </span>
      </a>
      <nav class="fg-nav">
        <a :href="DOCS_URL" target="_blank" rel="noreferrer">Docs</a>
        <a :href="GITHUB_URL" target="_blank" rel="noreferrer">GitHub</a>
        <button class="fg-toggle" @click="toggleTheme" aria-label="Toggle color theme" type="button">
          <svg v-if="theme === 'dark'" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
          <svg v-else width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z" />
          </svg>
        </button>
      </nav>
    </header>
    <div class="fg-rule fg-strong" />
    <slot />
  </div>
</template>
