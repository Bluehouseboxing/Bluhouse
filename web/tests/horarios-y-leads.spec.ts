import { expect, test } from "@playwright/test";

const MOCK = "http://localhost:3199";

test.describe("Horarios (API real del club)", () => {
  test("muestra las clases de la API agrupadas por día, con cupos y enlace de reserva por WhatsApp", async ({ page }) => {
    await page.goto("/horarios");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Elige tu hora");
    await expect(page.getByText("Boxeo Fundamentos")).toBeVisible();
    await expect(page.getByText("Mañana ·").first()).toBeVisible();
    await expect(page.getByText("Clase llena")).toBeVisible(); // BETS sin cupo
    const reservar = page.getByRole("link", { name: /Reservar Boxeo Fundamentos/ });
    const href = decodeURIComponent((await reservar.getAttribute("href"))!);
    expect(href).toContain("https://wa.me/573058166733?text=");
    expect(href).toContain("Boxeo Fundamentos");
    // la clase llena ofrece lista de espera, no "Reservar"
    await expect(page.getByRole("link", { name: /lista de espera de BETS/ })).toBeVisible();
  });

  test("los filtros por programa muestran solo ese programa", async ({ page }) => {
    await page.goto("/horarios");
    await page.getByRole("button", { name: "Kids", exact: true }).click();
    await expect(page.getByText("Box Kids").first()).toBeVisible();
    await expect(page.getByText("Boxeo Fundamentos")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Kids", exact: true })).toHaveAttribute("aria-pressed", "true");
  });

  test("la hora se muestra en hora de Bogotá aunque el navegador esté en otra zona", async ({ browser }) => {
    const ctx = await browser.newContext({ timezoneId: "Asia/Tokyo" });
    const page = await ctx.newPage();
    await page.goto("http://localhost:3101/horarios");
    await expect(page.getByText(/^6:00\s?a\.\s?m\.$/).first()).toBeVisible(); // la clase de las 6:00 a. m. de Bogotá
    await ctx.close();
  });
});

test.describe("Formulario de clase de prueba", () => {
  test("exige autorización y, al enviarlo, crea el lead en la API", async ({ page }) => {
    await page.goto("/horarios");
    const form = page.getByRole("form", { name: "Agenda tu clase de prueba" });
    await form.getByLabel("Tu nombre").fill("Mariana Ortega");
    await form.getByLabel(/Tu celular/).fill("300 123 4567");
    await form.getByLabel("¿Qué te interesa?").selectOption("BETS");
    await form.getByLabel("¿Cómo supiste de nosotros?").selectOption("Instagram");

    // sin marcar la autorización, el navegador bloquea el envío
    await form.getByRole("button", { name: /Quiero mi clase de prueba/ }).click();
    await expect(page.getByRole("status")).toHaveCount(0);

    await form.getByLabel(/Autorizo a Blue House Boxing/).check();
    await form.getByRole("button", { name: /Quiero mi clase de prueba/ }).click();
    await expect(page.getByRole("status")).toContainText("recibimos tus datos");

    const leads = await (await page.request.get(`${MOCK}/__leads`)).json();
    expect(leads.at(-1)).toMatchObject({ name: "Mariana Ortega", interest: "BETS", source: "Instagram", consent: true });
  });

  test("el campo señuelo no es visible ni alcanzable con el teclado", async ({ page }) => {
    await page.goto("/horarios");
    const decoy = page.locator('input[name="website"]');
    await expect(decoy).toHaveAttribute("tabindex", "-1");
    await expect(decoy).not.toBeInViewport();
  });

  test("si el servidor falla, avisa y ofrece WhatsApp (no se queda cargando)", async ({ page }) => {
    await page.route("**/api/lead", (route) => route.fulfill({ status: 502, json: { message: "No pudimos registrar tus datos ahora. Escríbenos por WhatsApp." } }));
    await page.goto("/horarios");
    const form = page.getByRole("form", { name: "Agenda tu clase de prueba" });
    await form.getByLabel("Tu nombre").fill("Camilo Beltrán");
    await form.getByLabel(/Tu celular/).fill("3001234567");
    await form.getByLabel("¿Cómo supiste de nosotros?").selectOption("Google");
    await form.getByLabel(/Autorizo a Blue House Boxing/).check();
    await form.getByRole("button", { name: /Quiero mi clase de prueba/ }).click();
    await expect(form.getByRole("alert")).toContainText("Escríbenos por WhatsApp");
    await expect(form.getByRole("button", { name: /Quiero mi clase de prueba/ })).toBeEnabled();
  });

  test("la política de privacidad es alcanzable desde el formulario", async ({ page }) => {
    await page.goto("/horarios");
    await page.getByRole("form", { name: "Agenda tu clase de prueba" }).getByRole("link", { name: "política de privacidad" }).click();
    await expect(page).toHaveURL(/\/privacidad$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Tus datos");
  });
});
