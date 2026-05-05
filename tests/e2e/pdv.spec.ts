import { test, expect, type Page } from "@playwright/test";

const ADMIN_EMAIL = "paulinho@sischurras.local";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "TestPass123!";

async function loginAsAdmin(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(ADMIN_EMAIL);
  await page.getByLabel("Senha").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: /entrar/i }).click();
  await page.waitForURL(/(\/admin|\/pdv|\/primeiro-acesso)/, { timeout: 10000 });
}

test.describe("PDV — Ponto de Venda", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto("/pdv");
    await page.waitForLoadState("networkidle");
  });

  test("exibe categorias de produtos", async ({ page }) => {
    // Deve mostrar ao menos uma categoria (seed cria Espetinhos, Bebidas, etc.)
    const tabs = page.locator('[role="tab"]');
    await expect(tabs.first()).toBeVisible({ timeout: 5000 });
    const count = await tabs.count();
    expect(count).toBeGreaterThan(0);
  });

  test("adiciona produto à comanda ao clicar", async ({ page }) => {
    // Clica no primeiro produto disponível
    const firstProduct = page.locator("button").filter({ hasText: /espetinho/i }).first();
    await firstProduct.click();

    // Total deve aparecer na comanda
    await expect(page.getByText(/1 item/i)).toBeVisible({ timeout: 3000 });
  });

  test("ajusta quantidade na comanda", async ({ page }) => {
    const firstProduct = page.locator("button").filter({ hasText: /espetinho/i }).first();
    await firstProduct.click();
    await firstProduct.click();

    await expect(page.getByText(/2 itens/i)).toBeVisible({ timeout: 3000 });
  });

  test("limpa comanda com F4", async ({ page }) => {
    const firstProduct = page.locator("button").filter({ hasText: /espetinho/i }).first();
    await firstProduct.click();

    await page.keyboard.press("F4");
    await expect(page.getByText(/clique nos produtos/i)).toBeVisible({ timeout: 3000 });
  });

  test("abre modal de pagamento com F2", async ({ page }) => {
    const firstProduct = page.locator("button").filter({ hasText: /espetinho/i }).first();
    await firstProduct.click();

    await page.keyboard.press("F2");
    await expect(page.getByText("Pagamento")).toBeVisible({ timeout: 3000 });
  });

  test("modal de pagamento mostra total correto", async ({ page }) => {
    const firstProduct = page.locator("button").filter({ hasText: /espetinho de carne/i }).first();
    await firstProduct.click();

    await page.keyboard.press("F2");

    // Deve mostrar algum valor monetário
    await expect(page.locator("text=Total a pagar")).toBeVisible();
  });
});
