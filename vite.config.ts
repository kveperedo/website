import { cloudflare } from "@cloudflare/vite-plugin";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const isTest = process.env.VITEST === "true";

const config = defineConfig(({ command }) => ({
    server: {
        // Allow the Tailscale hostname.
        allowedHosts: ["kevin-macbook", "macbook-server"],
        // Use the next available port when the preferred port is already occupied.
        strictPort: false,
    },
    define: {
        __LOCAL_DEV_SERVER__: JSON.stringify(command === "serve"),
    },
    resolve: { tsconfigPaths: true },
    plugins: [
        ...(isTest
            ? []
            : [devtools(), cloudflare({ viteEnvironment: { name: "ssr" } }), tanstackStart()]),
        tailwindcss(),
        viteReact(),
        babel({
            presets: [reactCompilerPreset()],
            // LocatorJS (data-id): injects data-locatorjs-* for the browser extension.
            plugins:
                command === "serve" && !isTest
                    ? [["@locator/babel-jsx/dist", { env: "development" }]]
                    : [],
        }),
    ],
    test: {
        environment: "node",
        include: ["src/**/*.test.{ts,tsx}"],
        setupFiles: ["./src/testing/setup.ts"],
        passWithNoTests: true,
    },
}));

export default config;
