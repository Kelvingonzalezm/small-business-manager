import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { sql } from "../app/lib/db.ts";

const baseUrl = process.env.WDD430_QA_URL ?? "http://127.0.0.1:3100";
const databaseUrl = process.env.DATABASE_URL;
const parsedBaseUrl = new URL(baseUrl);
const databaseHost = databaseUrl ? new URL(databaseUrl).hostname : "";
const localHosts = ["localhost", "127.0.0.1", "::1", "[::1]"];

if (!localHosts.includes(parsedBaseUrl.hostname)) {
  throw new Error("Contrast QA only runs against a local application.");
}
if (!localHosts.includes(databaseHost)) {
  throw new Error("Contrast QA only runs against a local PostgreSQL database.");
}

const directory =
  process.env.WDD430_CONTRAST_OUTPUT ??
  path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../WDD430_W06_Final_Evidence/contrast/authjs-candidate",
  );
await mkdir(directory, { recursive: true });

const unique = randomUUID();
const password = `Qa-${randomBytes(24).toString("base64url")}`;
const user = {
  name: "WDD430 Contrast QA",
  email: `contrast-qa-${unique}@example.test`,
  password,
};
const browser = await chromium.launch({
  headless: true,
  executablePath:
    process.env.WDD430_CHROME_PATH ??
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
});
const context = await browser.newContext();
const page = await context.newPage();
const results = [];
let userCreated = false;
let executionError;

async function capture(viewport, name, ready) {
  if (ready) await ready;
  const analysis = await page.evaluate(() => {
    const colorCanvas = document.createElement("canvas");
    colorCanvas.width = 1;
    colorCanvas.height = 1;
    const colorContext = colorCanvas.getContext("2d", {
      willReadFrequently: true,
    });
    if (!colorContext) throw new Error("Canvas color conversion is unavailable.");
    const colorCache = new Map();

    function parseColor(value) {
      if (colorCache.has(value)) return colorCache.get(value);
      colorContext.clearRect(0, 0, 1, 1);
      colorContext.fillStyle = "rgba(0, 0, 0, 0)";
      colorContext.fillStyle = value;
      colorContext.fillRect(0, 0, 1, 1);
      const [red, green, blue, alpha] = colorContext.getImageData(
        0,
        0,
        1,
        1,
      ).data;
      const color = { red, green, blue, alpha: alpha / 255 };
      colorCache.set(value, color);
      return color;
    }

    function composite(foreground, background, opacity = 1) {
      const alpha = foreground.alpha * opacity;
      return {
        red: foreground.red * alpha + background.red * (1 - alpha),
        green: foreground.green * alpha + background.green * (1 - alpha),
        blue: foreground.blue * alpha + background.blue * (1 - alpha),
        alpha: 1,
      };
    }

    function backgroundFor(element) {
      const ancestors = [];
      for (let current = element; current; current = current.parentElement) {
        ancestors.push(current);
      }

      let background = { red: 255, green: 255, blue: 255, alpha: 1 };
      for (const ancestor of ancestors.reverse()) {
        const color = parseColor(getComputedStyle(ancestor).backgroundColor);
        if (color) background = composite(color, background);
      }
      return background;
    }

    function opacityFor(element) {
      let opacity = 1;
      for (let current = element; current; current = current.parentElement) {
        opacity *= Number(getComputedStyle(current).opacity);
      }
      return opacity;
    }

    function luminance(color) {
      const channels = [color.red, color.green, color.blue].map((channel) => {
        const normalized = channel / 255;
        return normalized <= 0.04045
          ? normalized / 12.92
          : ((normalized + 0.055) / 1.055) ** 2.4;
      });
      return (
        0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
      );
    }

    function ratio(foreground, background) {
      const light = Math.max(luminance(foreground), luminance(background));
      const dark = Math.min(luminance(foreground), luminance(background));
      return (light + 0.05) / (dark + 0.05);
    }

    const entries = [];
    function addEntry(element, text, colorValue, fontSize, fontWeight, kind) {
      const foreground = parseColor(colorValue);
      const background = backgroundFor(element);
      if (!foreground || !text.trim()) return;

      const effectiveForeground = composite(
        foreground,
        background,
        opacityFor(element),
      );
      const size = Number.parseFloat(fontSize);
      const weight = Number.parseInt(fontWeight, 10);
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      entries.push({
        text: text.trim().replace(/\s+/g, " ").slice(0, 100),
        kind,
        color: colorValue,
        background: `rgb(${Math.round(background.red)}, ${Math.round(background.green)}, ${Math.round(background.blue)})`,
        fontSize,
        fontWeight,
        large,
        disabled: Boolean(element.closest(":disabled")),
        ratio: Number(ratio(effectiveForeground, background).toFixed(2)),
      });
    }

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const element = node.parentElement;
      if (!element || !node.textContent?.trim()) continue;
      if (element.closest("script, style, noscript, [aria-hidden='true']")) {
        continue;
      }
      const style = getComputedStyle(element);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        Number(style.opacity) === 0
      ) {
        continue;
      }
      const range = document.createRange();
      range.selectNode(node);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      addEntry(
        element,
        node.textContent,
        style.color,
        style.fontSize,
        style.fontWeight,
        "text",
      );
    }

    for (const element of document.querySelectorAll("input, textarea")) {
      if (!element.placeholder) continue;
      const style = getComputedStyle(element, "::placeholder");
      if (style.color === "rgba(0, 0, 0, 0)") continue;
      addEntry(
        element,
        element.placeholder,
        style.color,
        style.fontSize,
        style.fontWeight,
        "placeholder",
      );
    }

    return {
      entries,
      horizontalOverflow:
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    };
  });

  const aaFailures = analysis.entries.filter(
    (entry) => entry.ratio < (entry.large ? 3 : 4.5) && !entry.disabled,
  );
  const aaaFailures = analysis.entries.filter(
    (entry) => entry.ratio < (entry.large ? 4.5 : 7) && !entry.disabled,
  );
  const screenshot = path.join(directory, `${viewport}-${name}.png`);
  await page.screenshot({ path: screenshot, fullPage: true });
  results.push({
    viewport,
    state: name,
    screenshot: path.basename(screenshot),
    horizontalOverflow: analysis.horizontalOverflow,
    measuredTextRuns: analysis.entries.length,
    aaFailures,
    aaaFailures,
    disabledTextBelowThreshold: analysis.entries.filter(
      (entry) => entry.disabled && entry.ratio < (entry.large ? 4.5 : 7),
    ),
  });
}

async function go(pathname) {
  await page.goto(new URL(pathname, baseUrl).toString());
}

try {
  const registration = await context.request.post(
    new URL("/api/auth/register", baseUrl).toString(),
    { data: user },
  );
  assert.equal(registration.status(), 201);
  userCreated = true;

  await go("/login");
  await page.locator("#email").fill(user.email);
  await page.locator("#password").fill(user.password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL((url) => url.pathname === "/");

  for (const viewport of [
    { name: "desktop-1440x900", width: 1440, height: 900 },
    { name: "mobile-390x844", width: 390, height: 844 },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    await go("/login");
    await capture(viewport.name, "login", page.getByRole("heading").waitFor());

    await go("/login?error=CredentialsSignin");
    await capture(
      viewport.name,
      "login-error",
      page.locator("p[role='alert']").waitFor(),
    );

    await go("/register");
    await capture(viewport.name, "register");

    await page.locator("#name").fill(user.name);
    await page.locator("#email").fill(user.email);
    await page.locator("#password").fill(user.password);
    await page.getByRole("button", { name: "Register" }).click();
    await page.locator("p[role='alert']").waitFor();
    await page.locator("#password").fill("");
    await capture(viewport.name, "register-error");

    await go("/");
    await capture(
      viewport.name,
      "dashboard-empty",
      page
        .getByText("There are no saved products or suppliers for this account yet.")
        .waitFor(),
    );

    await go("/products");
    await capture(
      viewport.name,
      "products-empty",
      page.getByText("No products yet").waitFor(),
    );

    await page.route("**/api/products", (route) =>
      route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "QA simulated product load failure." }),
      }),
    );
    await go("/products");
    await capture(
      viewport.name,
      "products-error",
      page.getByText("QA simulated product load failure.").waitFor(),
    );
    await page.unroute("**/api/products");

    await go("/suppliers");
    await capture(
      viewport.name,
      "suppliers-empty",
      page.getByText("No suppliers yet").waitFor(),
    );

    await page.route("**/api/suppliers", (route) =>
      route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "QA simulated supplier load failure." }),
      }),
    );
    await go("/suppliers");
    await capture(
      viewport.name,
      "suppliers-error",
      page.getByText("QA simulated supplier load failure.").waitFor(),
    );
    await page.unroute("**/api/suppliers");
  }

  const productResponse = await context.request.post(
    new URL("/api/products", baseUrl).toString(),
    {
      data: {
        name: "Contrast QA product",
        description: "Synthetic visual QA record",
        price: "14.50",
        quantity: 4,
        supplierId: null,
      },
    },
  );
  assert.equal(productResponse.status(), 201);
  const { product } = await productResponse.json();

  const supplierResponse = await context.request.post(
    new URL("/api/suppliers", baseUrl).toString(),
    {
      data: {
        name: "Contrast QA supplier",
        email: "contrast-supplier@example.test",
        phone: "555-0101",
      },
    },
  );
  assert.equal(supplierResponse.status(), 201);

  for (const viewport of [
    { name: "desktop-1440x900", width: 1440, height: 900 },
    { name: "mobile-390x844", width: 390, height: 844 },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await go("/");
    await capture(
      viewport.name,
      "dashboard-populated",
      page.getByText("Business metrics").waitFor(),
    );

    await go("/products");
    await capture(
      viewport.name,
      "products-populated",
      page.getByText("Contrast QA product").waitFor(),
    );

    await go(`/products/${product.id}`);
    await capture(
      viewport.name,
      "product-details",
      page.getByText("Contrast QA product").waitFor(),
    );

    await go("/suppliers");
    await capture(
      viewport.name,
      "suppliers-populated",
      page.getByText("Contrast QA supplier").waitFor(),
    );
  }
} catch (error) {
  executionError =
    error instanceof Error ? `${error.name}: ${error.message}` : "Unknown failure";
} finally {
  await browser.close();
  if (userCreated) {
    await sql`DELETE FROM users WHERE email = ${user.email}`;
  }
}

const report = {
  source:
    "Local Auth.js combined candidate; Playwright computed CSS colors, not Chrome DevTools CSS Overview.",
  baseUrl,
  generatedAt: new Date().toISOString(),
  thresholds: {
    aaNormal: "4.5:1",
    aaLarge: "3:1",
    aaaNormal: "7:1",
    aaaLarge: "4.5:1",
  },
  executionError: executionError ?? null,
  results,
};
await writeFile(
  path.join(directory, "computed-style-contrast.json"),
  `${JSON.stringify(report, null, 2)}\n`,
);
await writeFile(
  path.join(directory, "README.txt"),
  [
    "Automated contrast evidence for the isolated Auth.js combined candidate.",
    "The screenshots and computed-style report are not output from Chrome DevTools CSS Overview.",
    "Desktop: 1440x900. Mobile: 390x844.",
    "Disabled controls are reported separately because WCAG excludes inactive UI controls from required contrast.",
    "",
  ].join("\n"),
);

const summary = results.reduce(
  (totals, result) => ({
    states: totals.states + 1,
    aaFailures: totals.aaFailures + result.aaFailures.length,
    aaaFailures: totals.aaaFailures + result.aaaFailures.length,
    horizontalOverflow: totals.horizontalOverflow + Number(result.horizontalOverflow),
  }),
  { states: 0, aaFailures: 0, aaaFailures: 0, horizontalOverflow: 0 },
);
console.log(JSON.stringify(summary, null, 2));
if (executionError) {
  throw new Error(executionError);
}
if (summary.aaFailures > 0 || summary.aaaFailures > 0) {
  process.exitCode = 1;
}
