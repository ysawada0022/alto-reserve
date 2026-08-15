import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    /**
     * DBがHeroku（米国）にあるため、1回の問い合わせに数百ミリ秒かかる。
     * 既定の5秒では、複数回やり取りするテストが時間切れになる。
     */
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
