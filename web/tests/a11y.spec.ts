import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { ROUTES } from "./routes";

for (const path of ROUTES) {
  test(`axe (WCAG 2.2 AA) sin violaciones en ${path}`, async ({ page }) => {
    await page.goto(path);
    // Esperar a que el CSS de revelado termine para no medir contraste a media animación.
    await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} nodo(s) → ${v.nodes[0]?.target.join(" ")}`);
    expect(summary, summary.join("\n")).toEqual([]);
  });
}

test("navegación con teclado: el primer Tab lleva al enlace 'Saltar al contenido'", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Saltar al contenido" })).toBeFocused();
});

test("menú móvil: se cierra con Escape y al navegar, y el foco vuelve al botón", async ({ page, isMobile }) => {
  test.skip(!isMobile, "solo móvil");
  await page.goto("/");
  const details = page.locator("header details");
  await page.locator("header summary").click();
  await expect(details).toHaveAttribute("open", "");
  await page.keyboard.press("Escape");
  await expect(details).not.toHaveAttribute("open", "");
  await expect(page.locator("header summary")).toBeFocused();

  await page.locator("header summary").click();
  await page.getByRole("link", { name: "Precios", exact: true }).last().click();
  await expect(page).toHaveURL(/\/precios$/);
  await expect(details).not.toHaveAttribute("open", "");
});

test("selector de programa: tras responder, el foco pasa al nuevo panel (teclado)", async ({ page }) => {
  await page.goto("/#encuentra-tu-programa");
  const sec = page.locator("#encuentra-tu-programa");
  await sec.getByRole("button", { name: /Yo \(adolescente o adulto\)/ }).focus();
  await page.keyboard.press("Enter");
  await expect(sec.getByRole("heading", { name: /Qué quieres lograr/i })).toBeVisible();
  await expect(sec.locator("[tabindex='-1']").first()).toBeFocused();
});

test("'Pausar animaciones' detiene el movimiento global (WCAG 2.2.2)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pausar animaciones" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await expect(page.getByRole("button", { name: "Reanudar animaciones" })).toHaveAttribute("aria-pressed", "true");
});

test("con 'reducir movimiento' el video no descarga el mp4", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const media: string[] = [];
  page.on("request", (r) => r.url().endsWith(".mp4") && media.push(r.url()));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(media).toEqual([]);
  await ctx.close();
});
