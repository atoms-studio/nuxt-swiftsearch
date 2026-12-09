import { describe, it, expect } from "vitest";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { setup, url } from "@nuxt/test-utils/e2e";
import { createPage } from "./utils/page";
import { ensureNuxtBuild } from "./utils/prebuild";

/* eslint-disable jest/valid-describe-callback */

const fixtureRoot = fileURLToPath(new URL("./fixtures/parity", import.meta.url));

describe("swiftsearch error recovery with retry()", async () => {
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

  const openAndArm = async (mode: string) => {
    const page = await createPage("/");
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.goto(url(`/swift/error-recovery?mode=${mode}`), {
      waitUntil: "hydration",
      timeout: 60000,
    });
    await page.waitForLoadState("networkidle");

    const recoveryPage = page.getByTestId("error-recovery-page");
    const statusEl = page.getByTestId("status");
    await statusEl.waitFor({ state: "visible", timeout: 120000 });

    await page.waitForFunction(
      () => document.querySelector('[data-testid="status"]')?.textContent?.trim() === "idle",
      null,
      { timeout: 10000 },
    );

    // Arm the one-shot failure, then trigger a client-side refinement search.
    await page.getByTestId("arm-failure").click();
    const checkbox = recoveryPage.locator("input[type='checkbox']").first();
    await checkbox.waitFor({ state: "visible", timeout: 60000 });
    await checkbox.check();

    return { page, pageErrors, recoveryPage };
  };

  it("mode=default: a failed search throws the fatal error with the real message", async () => {
    const { page, pageErrors } = await openAndArm("default");

    await page
      .waitForFunction(
        () => document.querySelector('[data-testid="status"]')?.textContent?.trim() === "error",
        null,
        { timeout: 10000 },
      )
      .catch(() => {});
    await page.waitForTimeout(1500);

    const fatal = pageErrors.find((message) => message.includes("simulated search failure"));
    expect(
      fatal,
      `expected a pageerror containing "simulated search failure", got: ${JSON.stringify(pageErrors)}`,
    ).toBeTruthy();

    await page.close();
  });

  for (const mode of ["root", "state-results"] as const) {
    it(`mode=${mode}: surfaces a failed search without crashing and recovers on retry`, async () => {
      const { page, pageErrors, recoveryPage } = await openAndArm(mode);

      // The failed search must surface through status/error — not through an
      // unhandled error or the Nuxt error overlay.
      await page.waitForFunction(
        () => document.querySelector('[data-testid="status"]')?.textContent?.trim() === "error",
        null,
        { timeout: 10000 },
      );
      const errorText = (await page.getByTestId("error").textContent())?.trim();
      expect(errorText).toContain("simulated search failure");
      expect(await page.locator("#nuxt-error, .nuxt-error-page").count()).toBe(0);

      // Retry replays the failed refinement against the restored helper state.
      await page.getByTestId("retry").click();
      await page.waitForFunction(
        () => document.querySelector('[data-testid="status"]')?.textContent?.trim() === "idle",
        null,
        { timeout: 10000 },
      );

      const selected = await recoveryPage.locator(".ais-RefinementList-item--selected").count();
      expect(selected).toBeGreaterThan(0);
      const hits = await recoveryPage.locator(".ais-Hits-item").count();
      expect(hits).toBeGreaterThan(0);

      expect(pageErrors).toEqual([]);

      await page.close();
    });
  }
});
