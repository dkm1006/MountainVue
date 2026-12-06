import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";

import {
  developmentClientSource,
  entrypointInputs,
  mountainvueEntrypoints,
} from "./mountainvue-entrypoints.mjs";
import {
  developmentBoundaryUrl,
  mountainvueUseClient,
} from "./mountainvue-use-client.mjs";

const require = createRequire(mountainvue.toolchain_package_json);
const projectRequire = createRequire(
  path.join(mountainvue.frontend_root, "package.json"),
);
const resolveVue = (source) => {
  try {
    return projectRequire.resolve(source);
  } catch {
    return require.resolve(source);
  }
};
const { defineConfig, isFileServingAllowed, normalizePath } = await import(
  pathToFileURL(require.resolve("vite")).href
);
const vue = (
  await import(pathToFileURL(require.resolve("@vitejs/plugin-vue")).href)
).default;
const compiler = require(resolveVue("vue/compiler-sfc"));
const vueRequire = createRequire(resolveVue("vue/package.json"));

const development =
  mountainvue.mode === "development" ? mountainvue : undefined;
const developmentBase = development?.base;
const clientBuild =
  mountainvue.mode === "build_client" ? mountainvue : undefined;
const ssrBuild = mountainvue.mode === "build_ssr" ? mountainvue : undefined;
const styleBuild =
  mountainvue.mode === "build_styles" ? mountainvue : undefined;
const backendSignal = development
  ? path.resolve(development.backend_signal)
  : undefined;
const entrypoints = clientBuild
  ? clientBuild.entrypoints
  : ssrBuild
    ? [ssrBuild.entrypoint]
    : [];
const styleEntries = Object.fromEntries(
  (styleBuild?.styles ?? []).map(({ name, path }) => [name, path]),
);

export default defineConfig({
  root: mountainvue.frontend_root,
  appType: "custom",
  base: developmentBase ?? "./",
  clearScreen: false,
  resolve: {
    alias: [
      {
        find: /^vue$/,
        replacement: resolveVue("vue/dist/vue.runtime.esm-bundler.js"),
      },
      {
        find: /^vue\/server-renderer$/,
        replacement: vueRequire.resolve(
          "@vue/server-renderer/dist/server-renderer.esm-bundler.js",
        ),
      },
    ],
    tsconfigPaths: true,
  },
  define: ssrBuild
    ? {
        "process.env.NODE_ENV": JSON.stringify(ssrBuild.environment),
        "process.env.SSR_RENDERING": "true",
        "process.env.LIVE_RELOAD_PORT": "0",
        global: "globalThis",
      }
    : clientBuild
      ? {
          "process.env.NODE_ENV": JSON.stringify("production"),
          "process.env.SSR_RENDERING": "false",
          "process.env.LIVE_RELOAD_PORT": "0",
        }
      : undefined,
  plugins: [
    mountainvueEntrypoints(entrypoints, ssrBuild ? "ssr" : "client"),
    mountainvueUseClient(ssrBuild ? "ssr" : "client", compiler.parse),
    vue({ compiler }),
    ...(development
      ? [
          {
            name: "mountainvue:development",
            configureServer(server) {
              server.middlewares.use(
                `${developmentBase}@mountainvue/client`,
                async (request, response, next) => {
                  const params = new URL(
                    request.url ?? "",
                    "http://mountainvue",
                  ).searchParams;
                  const viewPaths = params.getAll("view").map(normalizePath);
                  const fsPath = (file) =>
                    `/@fs/${encodeURI(file).replaceAll("#", "%23").replaceAll("?", "%3F")}`;
                  const fsUrl = (file) =>
                    `${developmentBase.slice(0, -1)}${fsPath(file)}`;
                  if (viewPaths.length === 0) {
                    response.statusCode = 400;
                    response.end("Missing MountainVue view");
                    return;
                  }

                  try {
                    const views = await Promise.all(
                      viewPaths.map(async (view) => {
                        if (
                          !path.isAbsolute(view) ||
                          !isFileServingAllowed(server.config, fsPath(view))
                        ) {
                          return fsUrl(view);
                        }
                        const resolved = await server.environments.client.pluginContainer.resolveId(view);
                        return developmentBoundaryUrl(developmentBase, resolved?.id) ?? fsUrl(view);
                      }),
                    );
                    const styles = params.getAll("style").map(normalizePath).map(fsUrl);
                    response.setHeader("Content-Type", "text/javascript");
                    response.end(
                      developmentClientSource(views, styles, developmentBase),
                    );
                  } catch (error) {
                    next(error);
                  }
                },
              );

              server.watcher.add(backendSignal);
              server.watcher.on("change", (changedPath) => {
                if (path.resolve(changedPath) === backendSignal) {
                  for (const environment of Object.values(
                    server.environments,
                  )) {
                    environment.moduleGraph.invalidateAll();
                  }
                  server.ws.send({ type: "full-reload" });
                }
              });
            },
          },
        ]
      : []),
  ],
  server: development
    ? {
        host: "127.0.0.1",
        port: development.port,
        strictPort: true,
        watch: {
          ignored: ["**/.mountainvue/**", "**/.mountainvue-vite/**"],
        },
      }
    : undefined,
  ssr: ssrBuild
    ? {
        target: "webworker",
        noExternal: true,
      }
    : undefined,
  build: clientBuild
    ? {
        outDir: clientBuild.output_dir,
        emptyOutDir: true,
        copyPublicDir: false,
        cssCodeSplit: true,
        minify: clientBuild.minify,
        sourcemap: "hidden",
        manifest: true,
        rolldownOptions: {
          input: entrypointInputs(clientBuild.entrypoints),
          output: {
            entryFileNames: "[name].js",
            chunkFileNames: "[name]-[hash].js",
            assetFileNames: "[name]-[hash][extname]",
          },
        },
      }
    : ssrBuild
      ? {
          ssr: true,
          outDir: ssrBuild.output_dir,
          emptyOutDir: ssrBuild.empty_output,
          copyPublicDir: false,
          minify: ssrBuild.minify,
          sourcemap: "hidden",
          rolldownOptions: {
            input: entrypointInputs([ssrBuild.entrypoint]),
            output: {
              format: "iife",
              name: "SSR",
              inlineDynamicImports: true,
              entryFileNames: "[name].js",
            },
          },
        }
      : styleBuild
        ? {
            outDir: styleBuild.output_dir,
            emptyOutDir: false,
            copyPublicDir: false,
            cssCodeSplit: true,
            minify: styleBuild.minify,
            rolldownOptions: {
              input: styleEntries,
              output: {
                assetFileNames: "[name][extname]",
              },
            },
          }
        : undefined,
});
