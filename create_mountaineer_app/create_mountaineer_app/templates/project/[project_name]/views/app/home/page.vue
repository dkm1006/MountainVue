{% if create_stub_files %}
{% raw %}
<script setup lang="ts">
import { computed } from "vue";
import DatabaseSetupPage from "../_common/database-setup-page.vue";
import FieldGuideLayout from "../_common/field-guide-layout.vue";
import { useServer } from "./.mountaineer";

const serverState = useServer();
const count = computed(() => serverState.items.length);
</script>

<template>
  <DatabaseSetupPage
    v-if="serverState.database_setup_required"
    :createdb-command="serverState.database_setup_required.createdb_command"
  />
  <FieldGuideLayout v-else>
    <div class="fg-split">
      <section class="fg-hero">
        <div class="fg-eyebrow fg-rise" style="animation-delay: 0.05s">
          <span class="fg-dot" />
          <span>Server-rendered &amp; live</span>
        </div>

        <h1 class="fg-display">
          <span class="fg-rise" style="display: block; animation-delay: 0.1s">
            Move fast.
          </span>
          <span class="fg-rise fg-pine" style="display: block; animation-delay: 0.18s">
            Climb mountains.
          </span>
        </h1>

        <p class="fg-lede fg-rise" style="animation-delay: 0.28s">
          Your app is on the map. This page is rendered from
          <code>controllers/home.py</code>, and will update dynamically when
          you take an action.
        </p>

        <div class="fg-cta fg-rise" style="animation-delay: 0.36s">
          <button
            class="fg-btn fg-primary"
            type="button"
            @click="serverState.new_detail({ signal: undefined })"
          >
            Pitch a new task
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          <a
            class="fg-btn fg-ghost"
            href="https://github.com/piercefreeman/mountaineer#readme"
            target="_blank"
            rel="noreferrer"
          >
            Read the guide
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M7 17 17 7M8 7h9v9" />
            </svg>
          </a>
        </div>
      </section>

      <aside class="fg-tasks fg-rise" style="animation-delay: 0.2s">
        <div class="fg-tasks-head">
          <h2>The route ahead</h2>
          <span class="fg-badge">
            {{ count }} {{ count === 1 ? "task" : "tasks" }}
          </span>
        </div>

        <div v-if="count === 0" class="fg-empty">
          <div class="fg-empty-title">No tasks yet</div>
          <p>Pitch your first task to start the climb.</p>
        </div>
        <div v-else class="fg-trail" :class="{ 'fg-has-line': count > 1 }">
          <a
            v-for="(item, index) in serverState.items"
            :key="item.id"
            class="fg-wp"
            :href="serverState.linkGenerator.detailController({ detail_id: item.id! })"
          >
            <span class="fg-node">{{ String(index + 1).padStart(2, "0") }}</span>
            <span class="fg-wp-body">
              <div class="fg-desc">{{ item.description }}</div>
              <div class="fg-elev">+{{ ((index + 1) * 1200).toLocaleString() }} m gain</div>
            </span>
            <svg class="fg-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </a>
        </div>
      </aside>
    </div>

    <div class="fg-rule" />
    <footer class="fg-foot">
      <span class="fg-foot-l">
        Edit <code>views/app/home/page.vue</code>
      </span>
      <span class="fg-foot-r">37.9235° N · 122.5965° W</span>
    </footer>
  </FieldGuideLayout>
</template>
{% endraw %}
{% endif %}
