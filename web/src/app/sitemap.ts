import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

const LAST_UPDATE = "2026-12-07"; // actualizar al cambiar el contenido de la ruta
const ROUTES: { path: string; priority: number; changeFrequency: "weekly" | "monthly" }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/horarios", priority: 0.9, changeFrequency: "weekly" },
  { path: "/precios", priority: 0.9, changeFrequency: "monthly" },
  { path: "/privacidad", priority: 0.2, changeFrequency: "monthly" },
  { path: "/bets", priority: 0.8, changeFrequency: "monthly" },
  { path: "/boxeo-para-ninos", priority: 0.8, changeFrequency: "monthly" },
  { path: "/boxeo-engativa", priority: 0.8, changeFrequency: "monthly" },
  { path: "/tienda", priority: 0.6, changeFrequency: "monthly" },
  { path: "/herramientas/temporizador-de-boxeo", priority: 0.6, changeFrequency: "monthly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((r) => ({ url: `${SITE.url}${r.path}`, lastModified: new Date(LAST_UPDATE), ...r }));
}
