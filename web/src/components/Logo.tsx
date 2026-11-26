/* eslint-disable @next/next/no-img-element */
// Logos vectoriales extraídos de LOGO_BLUE_HOUSE.pdf (paleta oficial).
export function LogoMark({ height = 40, className = "" }: { height?: number; className?: string }) {
  return (
    <img
      src="/brand/mark-light.svg"
      alt="Blue House Boxing"
      width={Math.round(height * 1.284)}
      height={height}
      className={className}
    />
  );
}

export function LogoFull({ height = 160, className = "" }: { height?: number; className?: string }) {
  return (
    <img
      src="/brand/logo-light.svg"
      alt="Blue House Boxing · Dream · Train · Fight"
      width={Math.round(height * 0.903)}
      height={height}
      className={className}
    />
  );
}
