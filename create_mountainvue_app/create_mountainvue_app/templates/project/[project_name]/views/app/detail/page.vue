{% if create_stub_files %}
{% raw %}
<script setup lang="ts">
import { computed, ref } from "vue";
import DatabaseSetupPage from "../_common/database-setup-page.vue";
import FieldGuideLayout from "../_common/field-guide-layout.vue";
import { useServer } from "./.mountainvue";

const serverState = useServer();
const text = ref("");
const homeHref = computed(() => serverState.linkGenerator.homeController({}));

async function saveDescription() {
  await serverState.update_text({
    detail_id: serverState.id!,
    requestBody: { description: text.value },
  });
  text.value = "";
}
</script>

<template>
  <DatabaseSetupPage
    v-if="serverState.database_setup_required"
    :createdb-command="serverState.database_setup_required.createdb_command"
  />
  <FieldGuideLayout v-else :home-href="homeHref">
    <main class="fg-hero-main">
      <div class="fg-eyebrow fg-rise" style="animation-delay: 0.05s">
        <span class="fg-dot" />
        <span>Task{{ serverState.id != null ? ` #${serverState.id}` : "" }}</span>
      </div>

      <h1 class="fg-display fg-rise" style="animation-delay: 0.1s; font-size: clamp(40px, 6vw, 72px)">
        Task <span class="fg-pine">details</span>
      </h1>

      <div class="fg-rise" style="animation-delay: 0.2s; margin-top: 26px">
        <a class="fg-back" :href="homeHref">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Back to the route
        </a>
      </div>
    </main>

    <section class="fg-panel fg-rise" style="animation-delay: 0.28s; margin-bottom: 40px">
      <div style="margin-bottom: 28px">
        <span class="fg-tag">Current description</span>
        <p class="fg-current">{{ serverState.description }}</p>
      </div>

      <div class="fg-rule" style="margin-bottom: 24px" />

      <span class="fg-tag">Update description</span>
      <div class="fg-input-row">
        <input
          v-model="text"
          class="fg-input"
          type="text"
          placeholder="Write a new description…"
        />
        <button
          class="fg-btn fg-primary"
          type="button"
          :disabled="!text.trim()"
          @click="saveDescription"
        >
          Save
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </button>
      </div>
    </section>

    <div class="fg-rule" />
    <footer class="fg-foot">
      <span class="fg-foot-l">
        Edit <code>views/app/detail/page.vue</code>
      </span>
      <span class="fg-foot-r">37.9235° N · 122.5965° W</span>
    </footer>
  </FieldGuideLayout>
</template>
{% endraw %}
{% endif %}
