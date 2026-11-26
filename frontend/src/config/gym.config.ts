// Configuracion estatica del gimnasio. En el futuro multi-tenant esto vendra
// de una llamada a la API (GET /api/v1/tenant/config o similar) resuelta antes
// de montar la app; hoy es un modulo estatico para simplificar el arranque.
export interface GymConfig {
  gymName: string
  brandPrimaryColor: string
  brandNavyColor: string
  /** Fondo del panel interno (dashboards/tablas) -- antes un blanco plano
      generico; con tinte navy se siente parte de la misma marca que la
      portada. Configurable en vivo desde Configuracion. */
  workspaceBackgroundColor: string
  logoUrl: string
  tagline: string
  address: string
  instagramHandle: string
  instagramUrl: string
  whatsappUrl: string
}

export const gymConfig: GymConfig = {
  gymName: 'Blue House Boxing',
  brandPrimaryColor: '#0053CC',
  brandNavyColor: '#0E1264',
  workspaceBackgroundColor: '#F3F5FB',
  logoUrl: '/brand/mark.svg',
  tagline: 'Dream · Train · Fight',
  address: 'Cl. 72A #74A-77, Piso 4, Engativá, Bogotá, Cundinamarca, Colombia',
  instagramHandle: '@bluehouse.boxing',
  instagramUrl: 'https://instagram.com/bluehouse.boxing',
  whatsappUrl: 'https://wa.me/573058166733',
}

export default gymConfig
