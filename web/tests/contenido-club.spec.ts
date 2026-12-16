import { expect, test } from "@playwright/test";

// Contenido que entregó el club el 4/12/2026 (traído del repo `bluehouse`): programas con clip, horario semanal y tienda.

test("portada: Golden Gloves, equipo de competencia y los tres formatos de BETS, con sus clips en el servidor", async ({ page, request }) => {
  await page.goto("/");
  for (const name of ["Golden Gloves", "Equipo de competencia", "Force", "Titan", "Fusion"]) {
    await expect(page.getByRole("heading", { name: new RegExp(`^${name}$`, "i") }).first()).toBeVisible();
  }
  // Cada video declara su póster; el mp4 con el mismo nombre debe existir (VideoLoop lo carga al entrar en pantalla).
  const posters = await page.locator("video").evaluateAll((vs) => vs.map((v) => v.getAttribute("poster")!));
  expect(posters.length).toBeGreaterThanOrEqual(7);
  for (const poster of posters) {
    expect(poster).toMatch(/^\/media\/[a-z-]+-poster\.webp$/);
    expect((await request.head(poster)).status(), poster).toBe(200);
    const mp4 = poster.replace("-poster.webp", ".mp4");
    expect((await request.head(mp4)).status(), mp4).toBe(200);
  }
});

test("horarios: el horario semanal del club se ve siempre, con el aforo de cada salón", async ({ page }) => {
  await page.goto("/horarios");
  await expect(page.getByRole("heading", { name: "Horario semanal" })).toBeVisible();
  await expect(page.getByText("Aforo 16 personas")).toBeVisible();
  await expect(page.getByText("Aforo 10 personas")).toBeVisible();
  await expect(page.getByText("Equipo de competencia")).toBeVisible();
});

test("tienda: cada artículo pregunta por WhatsApp y el uniforme muestra su precio", async ({ page }) => {
  await page.goto("/tienda");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Todo para entrenar");
  await expect(page.getByText("$250.000", { exact: true })).toBeVisible();
  expect(await page.locator('main a[href*="wa.me"]').count()).toBeGreaterThanOrEqual(14);
  const href = await page.getByRole("link", { name: /Preguntar por Uniforme Blue House Boxing/ }).getAttribute("href");
  expect(decodeURIComponent(href!)).toContain("Uniforme Blue House Boxing");
});
