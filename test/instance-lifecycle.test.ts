import { describe, it, expect } from "vitest";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { setup, url } from "@nuxt/test-utils/e2e";
import { createPage } from "./utils/page";
import { ensureNuxtBuild } from "./utils/prebuild";

/* eslint-disable jest/valid-describe-callback */

const fixtureRoot = fileURLToPath(new URL("./fixtures/parity", import.meta.url));

describe("AisInstantSearch keyed remount inside Suspense", async () => {
  ensureNuxtBuild(fixtureRoot);

  await setup({
    rootDir: fixtureRoot,
    browser: true,
    server: true,
    dev: false,
    build: false,
    nuxtConfig: {
      nitro: {
        output: {
          dir: resolve(fixtureRoot, ".output"),
        },
      },
    } as any,
  });

  it("remounting a keyed instance overlapping the old one never throws and keeps working", async () => {
    const page = await createPage("/");
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });

    await page.goto(url("/swift/instance-lifecycle"), {
      waitUntil: "hydration",
      timeout: 60000,
    });
    await page.waitForLoadState("networkidle");

    const lifecyclePage = page.getByTestId("lifecycle-page");
    await lifecyclePage
      .locator(".ais-Hits-item")
      .first()
      .waitFor({ state: "visible", timeout: 120000 });

    // Remount the instance several times. Each remount overlaps the async
    // setup of the replacement instance with the still-mounted previous one.
    for (let generation = 1; generation <= 3; generation++) {
      await page.getByTestId("remount").click();
      await page.waitForLoadState("networkidle");
      expect((await page.getByTestId("generation").textContent())?.trim()).toBe(String(generation));
      await lifecyclePage
        .locator(".ais-Hits-item")
        .first()
        .waitFor({ state: "visible", timeout: 120000 });
    }
    await page.waitForTimeout(500);
    await lifecyclePage
      .locator(".ais-Hits-item")
      .first()
      .waitFor({ state: "visible", timeout: 120000 });

    // Refinements still work on the replacement instance.
    const checkbox = lifecyclePage.locator("input[type='checkbox']").first();
    await checkbox.waitFor({ state: "visible", timeout: 60000 });
    await checkbox.check();
    await page.waitForTimeout(600);

    const selected = await lifecyclePage.locator(".ais-RefinementList-item--selected").count();
    expect(selected).toBeGreaterThan(0);
    const hitsAfterRefine = await lifecyclePage.locator(".ais-Hits-item").count();
    expect(hitsAfterRefine).toBeGreaterThan(0);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);

    await page.close();
  });
});
