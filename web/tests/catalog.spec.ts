import { expect, test } from "@playwright/test";
import { getCatalog } from "../src/lib/catalog";
import { PROGRAMS } from "../src/lib/site";

// getCatalog() es la pieza que hace que los precios del ERP lleguen al sitio: se prueba aislada con fetch simulado.
const realFetch = globalThis.fetch;
test.afterEach(() => {
  globalThis.fetch = realFetch;
});
const stub = (body: unknown, ok = true) => {
  globalThis.fetch = (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;
};

test("los precios de la API reemplazan a los estáticos (por nombre exacto, no por prefijo)", async () => {
  stub([
    { name: "Golden Gloves AM · Boxeo", price_cop: 260000, duration_days: 30, classes_included: null },
    { name: "Golden Gloves · Boxeo", price_cop: 310000, duration_days: 30, classes_included: null },
    { name: "12 entrenamientos", price_cop: 290000, duration_days: 30, classes_included: 12 },
  ]);
  const c = await getCatalog();
  expect(c.live).toBe(true);
  expect(c.programs.find((p) => p.id === "golden-gloves-am")!.price).toBe(260000);
  expect(c.programs.find((p) => p.id === "golden-gloves")!.price).toBe(310000);
  expect(c.packs.find((p) => p.sessions === 12)!.price).toBe(290000);
  // lo que la API no trae conserva su valor estático
  expect(c.programs.find((p) => p.id === "kids")!.price).toBe(PROGRAMS.find((p) => p.id === "kids")!.price);
});

test("si la API falla o responde vacío, el sitio usa los precios estáticos", async () => {
  stub({}, false);
  expect((await getCatalog()).live).toBe(false);
  stub([]);
  const c = await getCatalog();
  expect(c.live).toBe(false);
  expect(c.programs).toEqual(PROGRAMS);
  globalThis.fetch = (async () => {
    throw new Error("ECONNREFUSED");
  }) as unknown as typeof fetch;
  expect((await getCatalog()).live).toBe(false);
});

test("un precio inválido de la API (0 o negativo) se ignora", async () => {
  stub([{ name: "Kids · 6 a 12 años", price_cop: 0, duration_days: 30, classes_included: null }]);
  const c = await getCatalog();
  expect(c.programs.find((p) => p.id === "kids")!.price).toBe(60000);
});
