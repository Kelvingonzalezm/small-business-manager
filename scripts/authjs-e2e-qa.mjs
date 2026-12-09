import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { decode, encode } from "next-auth/jwt";
import { chromium } from "playwright-core";
import { fileURLToPath } from "node:url";
import {
  clearLoginAttempts,
  sql,
} from "../app/lib/db.ts";

const baseUrl = process.env.WDD430_QA_URL ?? "http://127.0.0.1:3100";
const databaseUrl = process.env.DATABASE_URL;
const authSecret = process.env.AUTH_SECRET;
const parsedBaseUrl = new URL(baseUrl);
const databaseHost = databaseUrl ? new URL(databaseUrl).hostname : "";
const resultsPath =
  process.env.WDD430_AUTHJS_QA_RESULTS ??
  path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../WDD430_W06_Final_Evidence/validation/authjs-e2e-candidate.json",
  );

if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(parsedBaseUrl.hostname)) {
  throw new Error("Auth.js E2E QA only runs against a local application.");
}
if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(databaseHost)) {
  throw new Error("Auth.js E2E QA only runs against a local PostgreSQL database.");
}
if (!authSecret) {
  throw new Error("Set a temporary AUTH_SECRET for the local QA server.");
}

const unique = randomUUID();
const password = `Qa-${randomBytes(24).toString("base64url")}`;
const wrongPassword = `Wrong-${randomBytes(24).toString("base64url")}`;
const firstUser = {
  name: "WDD430 QA User One",
  email: `authjs-e2e-one-${unique}@example.test`,
  password,
};
const secondUser = {
  name: "WDD430 QA User Two",
  email: `authjs-e2e-two-${unique}@example.test`,
  password: `Qa-${randomBytes(24).toString("base64url")}`,
};

const browser = await chromium.launch({
  headless: true,
  executablePath:
    process.env.WDD430_CHROME_PATH ??
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
});
const context = await browser.newContext();
const page = await context.newPage();
const api = context.request;
const results = {};

async function postJson(path, data) {
  return api.post(new URL(path, baseUrl).toString(), { data });
}

async function register(user) {
  const response = await postJson("/api/auth/register", user);
  assert.equal(response.status(), 201);
  return response.json();
}

async function login(email, loginPassword) {
  await page.goto(new URL("/login", baseUrl).toString());
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(loginPassword);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL((url) => url.pathname === "/");
}

async function failedLogin(email, loginPassword) {
  await page.goto(new URL("/login", baseUrl).toString());
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(loginPassword);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(
    (url) => url.pathname === "/login" && url.searchParams.has("error"),
  );
  return (await page.locator("p[role='alert']").innerText()).trim();
}

async function apiJson(path, method = "GET", data) {
  const response = await api.fetch(new URL(path, baseUrl).toString(), {
    method,
    data,
  });
  return {
    response,
    body: response.headers()["content-type"]?.includes("application/json")
      ? await response.json()
      : null,
  };
}

try {
  await page.goto(new URL("/products", baseUrl).toString());
  await page.waitForURL((url) => url.pathname === "/login");
  assert.equal(new URL(page.url()).pathname, "/login");
  const anonymousProducts = await api.get(
    new URL("/api/products", baseUrl).toString(),
  );
  assert.equal(anonymousProducts.status(), 401);
  results.anonymousProtection = "PASS";

  await register(firstUser);
  await register(secondUser);

  const unknownAccountError = await failedLogin(
    `missing-${unique}@example.test`,
    wrongPassword,
  );
  await clearLoginAttempts(`missing-${unique}@example.test`);
  const knownAccountError = await failedLogin(firstUser.email, wrongPassword);
  await clearLoginAttempts(firstUser.email);
  assert.equal(unknownAccountError, knownAccountError);
  assert.equal(knownAccountError, "Invalid email or password.");
  results.invalidCredentialsAndEnumeration = "PASS";

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const error = await failedLogin(firstUser.email, wrongPassword);
    assert.equal(error, "Invalid email or password.");
    if (attempt === 5) results.rateLimitBlockedSixth = "PASS";
  }
  const savedAttempts = await sql`
    SELECT COUNT(*)::int AS count
    FROM login_attempts
    WHERE email = ${firstUser.email}
  `;
  assert.equal(savedAttempts[0]?.count, 5);
  await clearLoginAttempts(firstUser.email);

  await login(firstUser.email, firstUser.password);
  const sessionCookie = (await context.cookies(baseUrl)).find((cookie) =>
    ["authjs.session-token", "__Secure-authjs.session-token"].includes(
      cookie.name,
    ),
  );
  assert.ok(sessionCookie, "Auth.js session cookie should be present");
  assert.equal(sessionCookie.httpOnly, true);
  assert.equal(sessionCookie.sameSite, "Lax");
  assert.equal(sessionCookie.secure, process.env.NODE_ENV === "production");
  results.cookieAttributes = "PASS";

  const nowSeconds = Math.floor(Date.now() / 1000);
  assert.ok(sessionCookie.expires > nowSeconds + 604_700);
  assert.ok(sessionCookie.expires <= nowSeconds + 604_801);
  const decodedSession = await decode({
    token: sessionCookie.value,
    secret: authSecret,
    salt: sessionCookie.name,
  });
  assert.ok(decodedSession?.exp);
  assert.ok(decodedSession.exp > nowSeconds + 604_700);
  assert.ok(decodedSession.exp <= nowSeconds + 604_801);

  const sessionResponse = await api.get(
    new URL("/api/auth/session", baseUrl).toString(),
  );
  assert.equal(sessionResponse.status(), 200);
  assert.equal((await sessionResponse.json()).user.email, firstUser.email);
  results.sessionCookieAndExpiry = "PASS";

  await page.goto(new URL("/", baseUrl).toString());
  assert.match(await page.locator("h1").innerText(), /WDD430 QA User One/);
  results.dashboard = "PASS";

  const createdProduct = await apiJson("/api/products", "POST", {
    name: "QA isolation product",
    description: "Synthetic Auth.js QA record",
    price: "14.50",
    quantity: 4,
    supplierId: null,
  });
  assert.equal(createdProduct.response.status(), 201);
  const productId = createdProduct.body.product.id;
  assert.equal((await apiJson(`/api/products/${productId}`)).response.status(), 200);
  const updatedProduct = await apiJson(`/api/products/${productId}`, "PUT", {
    name: "QA updated product",
    description: "Synthetic Auth.js QA record",
    price: "15.00",
    quantity: 5,
    supplierId: null,
  });
  assert.equal(updatedProduct.response.status(), 200);
  assert.equal(
    (await apiJson(`/api/products/${productId}`, "DELETE")).response.status(),
    200,
  );
  results.productsCrud = "PASS";

  const createdSupplier = await apiJson("/api/suppliers", "POST", {
    name: "QA temporary supplier",
    email: "qa-supplier@example.test",
    phone: "555-0101",
  });
  assert.equal(createdSupplier.response.status(), 201);
  const supplierId = createdSupplier.body.supplier.id;
  assert.equal((await apiJson(`/api/suppliers/${supplierId}`)).response.status(), 200);
  const updatedSupplier = await apiJson(`/api/suppliers/${supplierId}`, "PUT", {
    name: "QA updated supplier",
    email: "qa-supplier@example.test",
    phone: "555-0102",
  });
  assert.equal(updatedSupplier.response.status(), 200);
  assert.equal(
    (await apiJson(`/api/suppliers/${supplierId}`, "DELETE")).response.status(),
    200,
  );
  results.suppliersCrud = "PASS";

  const ownedProduct = await apiJson("/api/products", "POST", {
    name: "QA owned product",
    description: "Must remain private to test user one",
    price: "8.00",
    quantity: 2,
    supplierId: null,
  });
  const ownedSupplier = await apiJson("/api/suppliers", "POST", {
    name: "QA owned supplier",
    email: "owned-supplier@example.test",
    phone: null,
  });
  assert.equal(ownedProduct.response.status(), 201);
  assert.equal(ownedSupplier.response.status(), 201);
  const ownedProductId = ownedProduct.body.product.id;
  const ownedSupplierId = ownedSupplier.body.supplier.id;

  await page.goto(new URL("/", baseUrl).toString());
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL((url) => url.pathname === "/login");

  await login(secondUser.email, secondUser.password);
  const secondProducts = await apiJson("/api/products");
  const secondSuppliers = await apiJson("/api/suppliers");
  assert.equal(secondProducts.response.status(), 200);
  assert.equal(secondSuppliers.response.status(), 200);
  assert.equal(secondProducts.body.products.length, 0);
  assert.equal(secondSuppliers.body.suppliers.length, 0);

  for (const [path, body] of [
    [`/api/products/${ownedProductId}`, {
      name: "Unauthorized update",
      description: null,
      price: "8.00",
      quantity: 2,
      supplierId: null,
    }],
    [`/api/suppliers/${ownedSupplierId}`, {
      name: "Unauthorized update",
      email: "owned-supplier@example.test",
      phone: null,
    }],
  ]) {
    assert.equal((await apiJson(path)).response.status(), 404);
    assert.equal((await apiJson(path, "PUT", body)).response.status(), 404);
    assert.equal((await apiJson(path, "DELETE")).response.status(), 404);
  }
  results.crossUserReadUpdateDelete = "PASS";

  await page.goto(new URL("/", baseUrl).toString());
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL((url) => url.pathname === "/login");
  const loggedOutProducts = await api.get(
    new URL("/api/products", baseUrl).toString(),
  );
  assert.equal(loggedOutProducts.status(), 401);
  await page.goto(new URL("/suppliers", baseUrl).toString());
  await page.waitForURL((url) => url.pathname === "/login");
  assert.equal(new URL(page.url()).pathname, "/login");
  results.logoutAndPostLogoutProtection = "PASS";

  const expiredCookie = {
    ...sessionCookie,
    expires: nowSeconds - 1,
  };
  await context.clearCookies();
  await context.addCookies([expiredCookie]);
  await page.goto(new URL("/products", baseUrl).toString());
  await page.waitForURL((url) => url.pathname === "/login");
  assert.equal(new URL(page.url()).pathname, "/login");
  results.expiredBrowserCookieProtection = "PASS";

  const expiredToken = await encode({
    token: decodedSession,
    secret: authSecret,
    salt: sessionCookie.name,
    maxAge: -60,
  });
  await context.clearCookies();
  await context.addCookies([
    {
      ...sessionCookie,
      value: expiredToken,
      expires: nowSeconds + 120,
    },
  ]);
  await page.goto(new URL("/products", baseUrl).toString());
  await page.waitForURL((url) => url.pathname === "/login");
  assert.equal(new URL(page.url()).pathname, "/login");
  results.expiredJwtProtection = "PASS";
} finally {
  await browser.close();
  await clearLoginAttempts(firstUser.email);
  await clearLoginAttempts(secondUser.email);
  await sql`
    DELETE FROM login_attempts
    WHERE email = ${firstUser.email} OR email = ${secondUser.email}
  `;
  await sql`
    DELETE FROM users
    WHERE email = ${firstUser.email} OR email = ${secondUser.email}
  `;
}

await mkdir(path.dirname(resultsPath), { recursive: true });
await writeFile(
  resultsPath,
  `${JSON.stringify(
    {
      source: "Local Auth.js candidate against isolated Docker PostgreSQL.",
      productionDatabaseUsed: false,
      environment: process.env.NODE_ENV ?? "unspecified",
      results,
    },
    null,
    2,
  )}\n`,
);
console.log(JSON.stringify(results, null, 2));
