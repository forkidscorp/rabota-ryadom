import { test, expect } from "@playwright/test";

test("candidate completes two-step funnel", async ({ page }) => {
  const phone = `900${String(Date.now()).slice(-7)}`;
  await page.goto("/apply?source=hh&vacancy=test123&city=novosibirsk&utm_campaign=driver_1");
  await expect(page.getByText("Шаг 1 из 2")).toBeVisible();
  await page.getByLabel("Имя").fill("Александр");
  await page.getByLabel("Телефон").fill(phone);
  await expect(page.getByLabel("Город")).toHaveValue("Новосибирск");
  await page.getByRole("button", { name: "Продолжить →" }).click();
  await page.getByLabel("Возраст").fill("25");
  await page.getByRole("button", { name: /На авто/ }).click();
  await page.getByRole("button", { name: "Android" }).click();
  await page.getByRole("button", { name: "Никогда" }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Отправить анкету" }).click();
  await expect(page.getByRole("heading", { name: "Анкета заполнена" })).toBeVisible();
  const cta = page.getByRole("link", { name: /Продолжить регистрацию/ });
  await expect(cta).toHaveAttribute("href", /\/go\/[0-9a-f-]+/);
  const href = await cta.getAttribute("href");
  const publicId = href?.split("/").pop();
  expect(publicId).toBeTruthy();
  const status = await page.request.get(`/api/leads/${publicId}/status`);
  expect(status.ok()).toBeTruthy();
  await expect(status.json()).resolves.toMatchObject({ qualified: true });
});
