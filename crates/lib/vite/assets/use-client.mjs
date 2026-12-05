import { readFile } from "node:fs/promises";
import path from "node:path";

const WRAPPER_PREFIX = "\0mountaineer-client-wrapper:";
// The actual module keeps its real filesystem path with a query marker instead
// of a \0-prefixed virtual id: rollup's createFilter unconditionally rejects
// \0 ids, so Vite's TS transform and Vue's SFC compiler need a filesystem id.
const ACTUAL_QUERY = "mountaineer-client-actual";
const EXPORT_DEFAULT = /^\s*export\s+default\b/m;
const EXPORT_ALL = /^\s*export\s+\*\s+from\b/m;
const NAMED_EXPORTS = [
  /^\s*export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\b/gm,
  /^\s*export\s+class\s+([A-Za-z_$][\w$]*)\b/gm,
  /^\s*export\s+(?:const|let|var)\s+([A-Za-z_$][\w$]*)\b/gm,
  /^\s*export\s+\*\s+as\s+([A-Za-z_$][\w$]*)\s+from\b/gm,
];
const EXPORT_BLOCK =
  /^\s*export\s*\{([^}]*)\}\s*(?:from\s*["'][^"']+["'])?\s*;?/gm;

export function developmentBoundaryUrl(base, id) {
  if (id?.startsWith(WRAPPER_PREFIX)) {
    // Vite encodes the leading NUL in resolved virtual module URLs.
    return `${base}@id/__x00__${encodeURI(id.slice(1)).replaceAll("#", "%23").replaceAll("?", "%3F")}`;
  }
}

export function mountaineerUseClient(target, parseSfc) {
  const boundaryCache = new Map();
  const exportCache = new Map();

  return {
    name: "mountaineer:use-client",
    enforce: "pre",
    watchChange(id) {
      const filename = cleanId(id);
      boundaryCache.delete(filename);
      exportCache.delete(filename);
    },
    async resolveId(source, importer) {
      if (source.startsWith(WRAPPER_PREFIX) || isActualId(source)) {
        return source;
      }

      const actualImporter = isActualId(importer)
        ? cleanId(importer)
        : importer;
      const resolved = await this.resolve(source, actualImporter, {
        skipSelf: true,
      });
      if (!resolved || resolved.external) {
        return;
      }

      if (await isClientBoundary(resolved.id, boundaryCache, parseSfc)) {
        return isActualId(importer)
          ? actualId(cleanId(resolved.id))
          : `${WRAPPER_PREFIX}${cleanId(resolved.id)}`;
      }
      return isActualId(importer) ? resolved : undefined;
    },
    async load(id) {
      if (isActualId(id)) {
        return readFile(cleanId(id), "utf8");
      }
      if (!id.startsWith(WRAPPER_PREFIX)) {
        return;
      }

      const filename = id.slice(WRAPPER_PREFIX.length);
      const surface = await exportSurface(filename, exportCache);
      return target === "ssr"
        ? ssrBoundarySource(surface)
        : clientBoundarySource(filename, surface);
    },
  };
}

function actualId(filename) {
  return `${filename}?${ACTUAL_QUERY}`;
}

function isActualId(id) {
  if (!id) {
    return false;
  }
  const query = id.split("?", 2)[1];
  return query === ACTUAL_QUERY;
}

async function isClientBoundary(id, cache, parseSfc) {
  const filename = cleanId(id);
  if (
    id !== filename ||
    !path.isAbsolute(filename) ||
    filename.split(/[/\\]/).includes("node_modules") ||
    ![".vue", ".js", ".ts"].includes(path.extname(filename))
  ) {
    return false;
  }
  if (!cache.has(filename)) {
    const source = await readFile(filename, "utf8");
    if (filename.endsWith(".vue")) {
      const { descriptor } = parseSfc(source, { filename });
      cache.set(
        filename,
        [descriptor.scriptSetup, descriptor.script].some(
          (script) => script && hasUseClientDirective(script.content),
        ),
      );
    } else {
      cache.set(filename, hasUseClientDirective(source));
    }
  }
  return cache.get(filename);
}

function cleanId(id) {
  return id.split("?", 1)[0];
}

function hasUseClientDirective(source) {
  let remaining = source.replace(/^\uFEFF/, "").trimStart();
  while (remaining.startsWith("//") || remaining.startsWith("/*")) {
    if (remaining.startsWith("//")) {
      const end = remaining.indexOf("\n");
      remaining = end === -1 ? "" : remaining.slice(end + 1).trimStart();
    } else {
      const end = remaining.indexOf("*/", 2);
      remaining = end === -1 ? "" : remaining.slice(end + 2).trimStart();
    }
  }
  return /^(["'])use client\1(?:;|\s|$)/.test(remaining);
}

async function exportSurface(filename, cache) {
  if (filename.endsWith(".vue")) {
    return { hasDefault: true, named: [] };
  }
  if (cache.has(filename)) {
    return cache.get(filename);
  }
  const source = stripComments(await readFile(filename, "utf8"));
  if (EXPORT_ALL.test(source)) {
    throw new Error(
      "Modules marked 'use client' cannot use `export * from ...`. Re-export explicit component names instead.",
    );
  }

  let hasDefault = EXPORT_DEFAULT.test(source);
  const named = new Set();
  for (const pattern of NAMED_EXPORTS) {
    pattern.lastIndex = 0;
    for (const match of source.matchAll(pattern)) {
      named.add(match[1]);
    }
  }
  EXPORT_BLOCK.lastIndex = 0;
  for (const match of source.matchAll(EXPORT_BLOCK)) {
    for (const specifier of match[1].split(",")) {
      const parts = specifier.trim().split(/\s+as\s+/);
      const exported = parts.at(-1)?.trim();
      if (!exported || exported.startsWith("type ")) {
        continue;
      }
      if (exported === "default") {
        hasDefault = true;
      } else if (/^[A-Za-z_$][\w$]*$/.test(exported)) {
        named.add(exported);
      } else {
        throw new Error(
          `Unsupported export ${JSON.stringify(exported)} in a module marked 'use client'.`,
        );
      }
    }
  }

  const surface = { hasDefault, named: [...named].sort() };
  cache.set(filename, surface);
  return surface;
}

function ssrBoundarySource({ hasDefault, named }) {
  const exports = named
    .map(
      (name) =>
        `export const ${name} = createClientBoundary(${JSON.stringify(name)});`,
    )
    .join("\n");
  return `
import { defineComponent } from "vue";
const createClientBoundary = (exportName) => defineComponent({
  name: \`ClientBoundary(\${exportName})\`,
  inheritAttrs: false,
  setup: (_, { slots }) => () => slots.default?.(),
});
${hasDefault ? 'export default createClientBoundary("default");' : ""}
${exports}
`;
}

function clientBoundarySource(filename, { hasDefault, named }) {
  const exports = named
    .map(
      (name) =>
        `export const ${name} = createClientBoundary(actual.${name}, ${JSON.stringify(name)});`,
    )
    .join("\n");
  return `
import { defineComponent, h, onMounted, ref } from "vue";
import * as actual from ${JSON.stringify(actualId(filename))};
const createClientBoundary = (Actual, exportName) => defineComponent({
  name: \`ClientBoundary(\${exportName})\`,
  inheritAttrs: false,
  setup: (_, { attrs, slots }) => {
    const mounted = ref(false);
    onMounted(() => { mounted.value = true; });
    return () => mounted.value ? h(Actual, attrs, slots) : slots.default?.();
  },
});
${hasDefault ? 'export default createClientBoundary(actual.default, "default");' : ""}
${exports}
`;
}

function stripComments(source) {
  let output = "";
  let quote;
  let lineComment = false;
  let blockComment = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    const next = source[index + 1];
    if (lineComment) {
      if (character === "\n") {
        lineComment = false;
        output += character;
      }
    } else if (blockComment) {
      if (character === "*" && next === "/") {
        blockComment = false;
        index += 1;
      } else if (character === "\n") {
        output += character;
      }
    } else if (quote) {
      output += character;
      if (character === quote && source[index - 1] !== "\\") {
        quote = undefined;
      }
    } else if (character === '"' || character === "'" || character === "`") {
      quote = character;
      output += character;
    } else if (character === "/" && next === "/") {
      lineComment = true;
      index += 1;
    } else if (character === "/" && next === "*") {
      blockComment = true;
      index += 1;
    } else {
      output += character;
    }
  }
  return output;
}
