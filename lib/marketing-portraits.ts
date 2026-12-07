import type { MarketingPageSlug } from './marketing-content';

export const marketingPortraits = {
  hero: '/images/marketing/portada.webp',
  gestores: '/images/marketing/gestores.webp',
  aliados: '/images/marketing/aliados.webp',
  developers: '/images/marketing/developers.webp',
  trazabilidad: '/images/marketing/trazabilidad.webp',
} as const;

export const developerArtwork = {
  editor: '/images/developers/api-editor.webp',
  webhook: '/images/developers/webhook-flow.webp',
} as const;

export const featureArtwork = {
  'transferencias-instantaneas': marketingPortraits.gestores,
  'billetera-segura': marketingPortraits.aliados,
  'trazabilidad-completa': marketingPortraits.trazabilidad,
  'api-integraciones': developerArtwork.editor,
  funciones: marketingPortraits.hero,
  seguridad: marketingPortraits.trazabilidad,
  precios: marketingPortraits.aliados,
  novedades: marketingPortraits.hero,
  dashboard: marketingPortraits.gestores,
  liquidaciones: marketingPortraits.gestores,
  reportes: marketingPortraits.trazabilidad,
  soporte: marketingPortraits.aliados,
  sandbox: developerArtwork.editor,
  'api-reference': developerArtwork.editor,
  'estado-api': developerArtwork.webhook,
} satisfies Record<MarketingPageSlug, string>;
