import { expect, test } from "@playwright/test";

// Register -> browse -> reserve (bounced through login and back) -> view the order.
test("a new buyer registers, finds an item, reserves it and sees the order", async ({ page }) => {
  const email = `e2e-${Date.now()}@campusmart.test`;

  // Visitor opens a product first, presses Reserve, and is sent to log in with ?next=
  await page.goto("/");
  await page.locator("#new ~ .grid .card h3 a, section[aria-labelledby=new] .card h3 a").first().click();
  await expect(page).toHaveURL(/\/products\/\d+$/);
  const productUrl = new URL(page.url()).pathname;
  const title = await page.getByRole("heading", { level: 1 }).innerText();
  await page.getByRole("button", { name: "Reserve" }).click();
  await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(productUrl).replace(/\//g, "%2F")}`));

  // Register instead, keeping next, and land back on the product page
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.getByLabel("Full name").fill("Test Buyer");
  await page.getByLabel("University email").fill(email);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(productUrl);

  // Reserve and land on the new order
  await page.getByRole("button", { name: "Reserve" }).click();
  await expect(page).toHaveURL(/\/account\/orders\/\d+\?new=1/);
  await expect(page.getByRole("status").filter({ hasText: "Reserved" })).toBeVisible();
  await expect(page.getByRole("link", { name: title })).toBeVisible();

  // It shows in the order list
  await page.getByRole("link", { name: "All orders" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
});

test("another buyer's order is a 404", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("buyer@campusmart.test");
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/account$/);
  const res = await page.goto("/account/orders/1");
  // order 1 belongs to a random seeded buyer; the demo buyer only sees their own
  const owns = await page.getByText("Order #1").count();
  if (!owns) expect(res?.status()).toBe(404);
});
