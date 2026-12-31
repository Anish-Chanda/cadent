import { defineConfig } from "vitest/config";
import { devtools } from "@tanstack/devtools-vite";

import { tanstackRouter } from "@tanstack/router-plugin/vite";

import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const config = defineConfig({
	plugins: [
		devtools(),
		tailwindcss(),
		tanstackRouter({ target: "react", autoCodeSplitting: true }),
		viteReact(),
	],
	resolve: {
		tsconfigPaths: true,
	},
	test: {
		globals: true,
		alias: {
			"@": new URL("./src", import.meta.url).pathname,
		},
		coverage: {
			provider: "v8",
			reporter: ["text", "lcov"],
      reportsDirectory: "./coverage",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
          "src/**/*.{test,spec}.{ts,tsx}",
          "src/**/*.d.ts",
          "src/routeTree.gen.ts",
      ],
		},
	},
	build: {
		// Output directly into the Go backend so it can be embedded in the binary
		outDir: "../backend/web/dist",
		emptyOutDir: true,
	},
	server: {
		proxy: {
			// Forward /api/* to Go as-is, no rewrite
			"/api": {
				target: "http://localhost:8080",
				changeOrigin: true,
			},
		},
	},
});

export default config;
