import { test, expect } from "@playwright/test";

const ADMIN_EMAIL = "paulinho@sischurras.local";
const VALID_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "TestPass123!";
const WRONG_PASSWORD = "SenhaErrada999";

test.describe("Autenticação", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
  });

  test("exibe formulário de login", async ({ page }) => {
    await expect(page.getByText("SisChurras")).toBeVisible();
    await expect(page.getByLabel("E-mail")).toBeVisible();
    await expect(page.getByLabel("Senha")).toBeVisible();
    await expect(page.getByRole("button", { name: /entrar/i })).toBeVisible();
  });

  test("exibe erro para credenciais inválidas", async ({ page }) => {
    await page.getByLabel("E-mail").fill(ADMIN_EMAIL);
    await page.getByLabel("Senha").fill(WRONG_PASSWORD);
    await page.getByRole("button", { name: /entrar/i }).click();

    await expect(page.getByText(/e-mail ou senha incorretos/i)).toBeVisible({ timeout: 5000 });
  });

  test("redireciona admin para /admin após login", async ({ page }) => {
    await page.getByLabel("E-mail").fill(ADMIN_EMAIL);
    await page.getByLabel("Senha").fill(VALID_PASSWORD);
    await page.getByRole("button", { name: /entrar/i }).click();

    // Admin vai para troca de senha no primeiro login ou para /admin
    await page.waitForURL(/(\/admin|\/primeiro-acesso)/, { timeout: 10000 });
  });

  test("rota protegida redireciona para /login", async ({ page }) => {
    await page.goto("/admin");
    await page.waitForURL(/\/login/, { timeout: 5000 });
  });

  test("rota PDV protegida redireciona para /login", async ({ page }) => {
    await page.goto("/pdv");
    await page.waitForURL(/\/login/, { timeout: 5000 });
  });
});
