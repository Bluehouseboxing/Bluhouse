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
  brandPrimaryColor: '#1E4FEB',
  brandNavyColor: '#0B1F4D',
  workspaceBackgroundColor: '#EEF2FB',
  logoUrl: '/favicon.svg',
  tagline: 'Dream · Train · Fight',
  address: 'Cl. 72A #74A-77, Piso 4, Engativá, Bogotá, Cundinamarca, Colombia',
  instagramHandle: '@bluehouse.boxing',
  instagramUrl: 'https://instagram.com/bluehouse.boxing',
  whatsappUrl: 'https://wa.me/message/BKQMLJHH7NJDC1',
}

export default gymConfig
