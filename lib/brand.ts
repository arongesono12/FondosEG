export const brandAssets = '/logo%20F';

/** Logo para superficies claras (tema claro). */
export const brandMarkLight = {
  src: `${brandAssets}/FondosEG.png`,
  width: 714,
  height: 614,
} as const;

/** Logo para superficies oscuras (tema oscuro). */
export const brandMarkDark = {
  src: `${brandAssets}/fondosegb.png`,
  width: 714,
  height: 614,
} as const;

/** Logo a color, para el hover. Mismo lienzo que los otros dos: se superponen. */
export const brandMarkColor = {
  src: `${brandAssets}/logo-color.svg`,
  width: 714,
  height: 614,
} as const;
