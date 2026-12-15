import { defineConfig } from "vitest/config";
import path from "path";
export default defineConfig({ resolve: { alias: { "@": import.meta.dirname } }, test: { environment: "node" } });
