import { defineConfig } from "vitest/config";
import { compile, compileModule } from "svelte/compiler";
import ts from "typescript";
import { fileURLToPath } from "node:url";

export default defineConfig({
  test: {
    setupFiles: ["./tests/setup.ts"],
    // Keep automatic resource loading disabled in Happy DOM, including in the inert document
    // used to render replies. Tests of untrusted HTML must not fetch linked resources. This stops
    // that loading; it doesn't block a fetch() a test makes itself.
    environmentOptions: {
      happyDOM: {
        settings: { enableIframePageLoading: false, enableCSSFileLoading: false, disableJavaScriptFileLoading: true },
      },
    },
  },
  resolve: {
    alias: { obsidian: fileURLToPath(new URL("./tests/obsidian.mock.ts", import.meta.url)) },
    conditions: ["browser"],
  },
  plugins: [
    {
      name: "svelte-tests",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith(".svelte")) {
          return compile(code, { filename: id, generate: "client", css: "injected", dev: true }).js;
        }
        if (id.endsWith(".svelte.ts")) {
          const js = ts.transpileModule(code, {
            compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
          }).outputText;
          return compileModule(js, { filename: id, generate: "client", dev: true }).js;
        }
      },
    },
  ],
});
