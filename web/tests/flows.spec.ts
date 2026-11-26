import { expect, test } from "@playwright/test";
import { ROUTES } from "./routes";

test.describe("Conversión", () => {
  test("el test de programa recomienda según las respuestas y arma el WhatsApp", async ({ page }) => {
    await page.goto("/#encuentra-tu-programa");
    const sec = page.locator("#encuentra-tu-programa");

    await sec.getByRole("button", { name: /Yo \(adolescente o adulto\)/ }).click();
    await sec.getByRole("button", { name: "Aprender a boxear" }).click();
    await sec.getByRole("button", { name: /Por la mañana/ }).click();
    await expect(sec.getByRole("heading", { name: "Golden Gloves AM" })).toBeVisible();
    const href = await sec.getByRole("link", { name: /Empezar por WhatsApp/ }).getAttribute("href");
    expect(href).toContain("https://wa.me/573058166733?text=");
    expect(decodeURIComponent(href!)).toContain("Golden Gloves AM");
    expect(decodeURIComponent(href!)).toContain("$252.000");

    await sec.getByRole("button", { name: /Repetir test/ }).click();
    await sec.getByRole("button", { name: /Mi hijo o hija/ }).click();
    await expect(sec.getByRole("heading", { name: "Kids" })).toBeVisible();

    await sec.getByRole("button", { name: /Repetir test/ }).click();
    await sec.getByRole("button", { name: /Yo \(adolescente o adulto\)/ }).click();
    await sec.getByRole("button", { name: "Las dos cosas" }).click();
    await expect(sec.getByRole("heading", { name: "Emerald Full" })).toBeVisible();
  });

  test("los precios coinciden con la lista oficial", async ({ page }) => {
    await page.goto("/precios");
    for (const price of ["$389.000", "$299.000", "$252.000", "$60.000", "$41.000", "$134.000", "$235.000", "$280.000"]) {
      await expect(page.getByText(price, { exact: true }).first()).toBeVisible();
    }
  });

  test("todos los enlaces de WhatsApp usan el número oficial y abren en pestaña nueva segura", async ({ page }) => {
    for (const path of ROUTES) {
      await page.goto(path);
      const links = await page.locator('a[href*="wa.me"]').evaluateAll((els) =>
        els.map((a) => ({ href: (a as HTMLAnchorElement).href, rel: a.getAttribute("rel"), target: a.getAttribute("target") })),
      );
      expect(links.length, path).toBeGreaterThan(0);
      for (const l of links) {
        expect(l.href, path).toMatch(/^https:\/\/wa\.me\/573058166733/);
        expect(l.target).toBe("_blank");
        expect(l.rel).toContain("noopener");
      }
    }
  });

  test("las FAQ se expanden y exponen su respuesta", async ({ page }) => {
    await page.goto("/");
    const q = page.getByText("¿Dónde queda Blue House Boxing?");
    await q.click();
    await expect(page.getByText("Es un cuarto piso")).toBeVisible();
  });
});

test.describe("Temporizador de rounds", () => {
  test("cuenta regresiva, pausa y reinicio", async ({ page }) => {
    await page.goto("/herramientas/temporizador-de-boxeo");
    const timer = page.getByRole("timer");
    await expect(timer).toContainText("3:00");
    await page.getByRole("button", { name: "Iniciar", exact: true }).click();
    await expect(timer.getByText("Prepárate").first()).toBeVisible();
    await page.waitForTimeout(1300);
    await expect(timer).not.toContainText("0:10");
    await page.getByRole("button", { name: "Pausar", exact: true }).click();
    await expect(page.getByRole("button", { name: "Continuar" })).toBeVisible();
    await page.getByRole("button", { name: "Reiniciar", exact: true }).click();
    await expect(timer).toContainText("3:00");
  });

  test("los preajustes y los ajustes cambian rounds, duración y descanso", async ({ page }) => {
    await page.goto("/herramientas/temporizador-de-boxeo");
    await page.getByRole("button", { name: "Principiante" }).click();
    await expect(page.getByRole("timer")).toContainText("2:00");
    await page.getByRole("button", { name: "Más Rounds" }).click();
    await expect(page.getByText("7", { exact: true })).toBeVisible();
  });
});

test.describe("Robustez visual", () => {
  for (const path of ROUTES) {
    test(`sin scroll horizontal en ${path}`, async ({ page }) => {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  test("sin errores de consola ni recursos rotos en la home", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });

  test("el menú móvil abre y todos sus enlaces responden", async ({ page, isMobile }) => {
    test.skip(!isMobile, "solo móvil");
    await page.goto("/");
    await page.locator("header summary").click();
    const hrefs = await page.locator('nav[aria-label="Menú móvil"] a').evaluateAll((a) => a.map((x) => (x as HTMLAnchorElement).pathname));
    expect(hrefs.length).toBeGreaterThanOrEqual(5);
    for (const h of hrefs) {
      const res = await page.request.get(h);
      expect(res.status(), h).toBe(200);
    }
  });
});
