import { expect, test } from "@playwright/test";

test("GitHub Pages questionnaire submits and opens partner registration", async ({ page }) => {
  await page.route("**/api/analytics/events", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  await page.route("**/api/leads", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ publicId: "72eb9c58-6820-442d-9554-6a82b64e04c0", qualified: true, redirectMode: "automatic" }),
    });
  });
  await page.route("**/api/leads/*/continue", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ url: "https://partner.example/registration" }) });
  });
  await page.route("https://partner.example/**", async (route) => {
    await route.fulfill({ status: 200, contentType: "text/html", body: "<h1>Регистрация партнёра</h1>" });
  });

  await page.goto("/?source=hh&vacancy=test123&city=novosibirsk&utm_campaign=driver_1");
  await expect(page.getByText("Шаг 1 из 2")).toBeVisible();
  await page.getByLabel("Имя").fill("Александр");
  await page.getByLabel("Телефон").fill("9001234567");
  await expect(page.getByLabel("Город")).toHaveValue("Новосибирск");
  await page.getByRole("button", { name: "Продолжить →" }).click();
  await page.getByLabel("Возраст").fill("25");
  await page.getByRole("button", { name: /На авто/ }).click();
  await page.getByRole("button", { name: "Android" }).click();
  await page.getByRole("button", { name: "Никогда" }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Отправить анкету" }).click();
  await expect(page.getByRole("heading", { name: "Анкета заполнена" })).toBeVisible();
  await page.getByRole("button", { name: /Продолжить регистрацию/ }).click();
  await expect(page).toHaveURL("https://partner.example/registration");
});
