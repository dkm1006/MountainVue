const ENTRY_PREFIX = "virtual:mountaineer-entry:";
const RESOLVED_ENTRY_PREFIX = `\0${ENTRY_PREFIX}`;
// Dev hydration cannot `import("@id/vue")` directly: Vue is aliased to an
// absolute file, so bare-id URL requests bypass the dep optimizer and answer
// 504 Outdated Optimize Dep. Routing the imports through a virtual module lets
// import-analysis rewrite them to the optimized deps with the current hash.
const DEV_RUNTIME_ID = "virtual:mountaineer-dev-runtime";
const RESOLVED_DEV_RUNTIME_ID = `\0${DEV_RUNTIME_ID}`;

export function entrypointInputs(entrypoints) {
  return Object.fromEntries(
    entrypoints.map((entrypoint, index) => [
      entrypoint.name,
      `${ENTRY_PREFIX}${index}`,
    ]),
  );
}

export function mountaineerEntrypoints(entrypoints, target) {
  return {
    name: "mountaineer:entrypoints",
    enforce: "pre",
    resolveId(source) {
      if (source.startsWith(ENTRY_PREFIX) || source === DEV_RUNTIME_ID) {
        return `\0${source}`;
      }
    },
    load(id) {
      if (id === RESOLVED_DEV_RUNTIME_ID) {
        return devRuntimeSource();
      }
      if (!id.startsWith(RESOLVED_ENTRY_PREFIX)) {
        return;
      }
      const index = Number(id.slice(RESOLVED_ENTRY_PREFIX.length));
      const entrypoint = entrypoints[index];
      if (!entrypoint) {
        throw new Error(`Unknown Mountaineer entrypoint ${id}`);
      }
      return target === "ssr"
        ? ssrSource(entrypoint.views)
        : clientSource(entrypoint.views);
    },
  };
}

export function developmentClientSource(views, styles, base) {
  return `
import "${base}@vite/client";
await Promise.all(${JSON.stringify(styles)}.map((source) => import(source)));
const { createSSRApp, h } = await import("${base}@id/${DEV_RUNTIME_ID}");
const modules = await Promise.all(
  ${JSON.stringify(views)}.map((source) => import(source)),
);
const components = modules.map((module) => module.default);
${appSource()}
${hydrateSource()}
`;
}

function devRuntimeSource() {
  return `
export { createSSRApp, h } from "vue";
`;
}

function staticViewsSource(views) {
  const imports = views
    .map(
      (view, index) =>
        `import Component${index} from ${JSON.stringify(view)};`,
    )
    .join("\n");
  const components = views.map((_, index) => `Component${index}`).join(", ");
  return `${imports}\nconst components = [${components}];`;
}

function appSource() {
  return `
const renderView = (index) => h(
  components[index],
  null,
  index + 1 < components.length ? { default: () => renderView(index + 1) } : undefined,
);
const createApp = () => {
  const app = createSSRApp({ render: () => renderView(0) });
  // Surface component errors in production instead of returning partial HTML.
  app.config.throwUnhandledErrorInProduction = true;
  return app;
};
`;
}

function hydrateSource() {
  return `
const root = document.getElementById("root");
if (!root) throw new Error("Mountaineer root element is missing");
createApp().mount(root);
`;
}

function clientSource(views) {
  return `
import { createSSRApp, h } from "vue";
${staticViewsSource(views)}
${appSource()}
${hydrateSource()}
`;
}

function ssrSource(views) {
  return `
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
${staticViewsSource(views)}
${appSource()}
export const Index = () => renderToString(createApp());
`;
}
