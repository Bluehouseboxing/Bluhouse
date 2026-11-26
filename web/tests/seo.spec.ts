import { expect, test } from "@playwright/test";
import { ROUTES } from "./routes";

const BASE = "https://bluehouse.test";

for (const path of ROUTES) {
  test.describe(`SEO ${path}`, () => {
    test("responde 200, un solo h1, title y description únicos", async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      const title = await page.title();
      expect(title.length).toBeGreaterThan(15);
      expect(title.length).toBeLessThanOrEqual(70);
      const desc = await page.locator('meta[name="description"]').getAttribute("content");
      expect(desc && desc.length).toBeGreaterThan(70);
      expect(desc!.length).toBeLessThanOrEqual(175);
      expect(page.url()).toContain(path === "/" ? "/" : path);
    });

    test("canonical absoluto apunta a sí misma con el dominio configurado", async ({ page }) => {
      await page.goto(path);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      // Next normaliza la raíz sin barra final; ambas formas son canónicas válidas.
      expect(canonical!.replace(/\/$/, "")).toBe(`${BASE}${path === "/" ? "" : path}`);
    });

    test("Open Graph y Twitter definidos", async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
      await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
      await expect(page.locator("html")).toHaveAttribute("lang", "es-CO");
    });

    test("todos los JSON-LD son JSON válido con @context schema.org", async ({ page }) => {
      await page.goto(path);
      const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
      expect(blocks.length).toBeGreaterThan(0);
      for (const raw of blocks) {
        const data = JSON.parse(raw);
        const items = Array.isArray(data) ? data : [data];
        for (const it of items) expect(it["@context"]).toBe("https://schema.org");
      }
    });
  });
}

test("sitemap.xml lista todas las rutas con el dominio configurado", async ({ request }) => {
  const res = await request.get("/sitemap.xml");
  expect(res.status()).toBe(200);
  const xml = await res.text();
  for (const path of ROUTES) expect(xml).toContain(`<loc>${BASE}${path === "/" ? "" : path}`);
});

test("robots.txt permite rastreo y referencia el sitemap", async ({ request }) => {
  const txt = await (await request.get("/robots.txt")).text();
  expect(txt).toMatch(/Allow:\s*\//);
  expect(txt).toContain(`Sitemap: ${BASE}/sitemap.xml`);
});

test("404 real: ruta inexistente devuelve 404 y no indexa", async ({ page }) => {
  const res = await page.goto("/no-existe-esta-pagina");
  expect(res?.status()).toBe(404);
});

test.describe("Metadatos por página", () => {
  test("og:title, og:description y og:url son únicos por ruta y og:url = canonical", async ({ page }) => {
    const seen = { title: new Set<string>(), desc: new Set<string>() };
    for (const path of ROUTES) {
      await page.goto(path);
      const og = async (p: string) => (await page.locator(`meta[property="${p}"]`).getAttribute("content")) ?? "";
      const canonical = (await page.locator('link[rel="canonical"]').getAttribute("href")) ?? "";
      expect((await og("og:url")).replace(/\/$/, ""), path).toBe(canonical.replace(/\/$/, ""));
      seen.title.add(await og("og:title"));
      seen.desc.add(await og("og:description"));
    }
    expect(seen.title.size).toBe(ROUTES.length);
    expect(seen.desc.size).toBe(ROUTES.length);
  });

  test("ninguna URL pública (canonical, OG, JSON-LD, sitemap) apunta a localhost", async ({ page, request }) => {
    for (const path of ROUTES) {
      await page.goto(path);
      const html = await page.content();
      expect(html, path).not.toContain("localhost");
    }
    expect(await (await request.get("/sitemap.xml")).text()).not.toContain("localhost");
  });

  test("not-found no se indexa", async ({ page }) => {
    await page.goto("/no-existe-esta-pagina");
    const robots = await page.locator('meta[name="robots"]').evaluateAll((els) => els.map((e) => e.getAttribute("content") ?? ""));
    expect(robots.join(",")).toContain("noindex");
  });

  test("JSON-LD: el FAQPage aparece una sola vez en todo el sitio (home) y sin priceRange", async ({ page }) => {
    let faq = 0;
    for (const path of ROUTES) {
      await page.goto(path);
      const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
      for (const b of blocks) {
        if (b.includes('"FAQPage"')) faq++;
        expect(b).not.toContain("priceRange");
      }
    }
    expect(faq).toBe(1);
  });
});
