import { expect, test } from "@playwright/test";
import { ROUTES } from "./routes";

// Teléfonos de 360 px (muy comunes en Colombia): ninguna página puede obligar a desplazarse de lado.
test.use({ viewport: { width: 360, height: 740 } });

for (const path of ROUTES) {
  test(`sin scroll horizontal a 360 px en ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const { scrollW, clientW } = await page.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    }));
    expect(scrollW, `${path}: scrollWidth ${scrollW} > ${clientW}`).toBeLessThanOrEqual(clientW);
  });
}
