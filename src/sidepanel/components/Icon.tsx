import type { SVGProps } from 'react';

/** Original 20px stroke icon set for A11Y Lens. Decorative unless given a `title`. */
const PATHS = {
  settings: 'M4 6h8M15 6h1M4 14h1M8 14h8M12 4v4M5 12v4',
  back: 'M12 15l-5-5 5-5',
  check: 'M4.5 10.5l3.5 3.5 7.5-8',
  alert: 'M10 3.5l7 12.5H3zM10 8.5v3.2M10 14v.01',
  info: 'M10 17a7 7 0 100-14 7 7 0 000 14zM10 9v4.5M10 6.6v.01',
  lock: 'M6 9V7a4 4 0 118 0v2M5 9h10v8H5z',
  globe:
    'M10 17a7 7 0 100-14 7 7 0 000 14zM3 10h14M10 3c2 2.2 2.8 4.5 2.8 7s-.8 4.8-2.8 7c-2-2.2-2.8-4.5-2.8-7S8 5.2 10 3z',
  refresh: 'M15.5 8A6 6 0 004.6 6.5M4.5 12a6 6 0 0010.9 1.5M4 3.5v3h3M16 16.5v-3h-3',
  external: 'M11 4h5v5M16 4l-7 7M14 12v4H4V6h4',
  cursor: 'M5 3l10 6.5-4.6 1.2L8.2 15z',
  trash: 'M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10',
  plug: 'M7 3v4M13 3v4M5 7h10v3a5 5 0 01-10 0zM10 15v3',
} as const;

export type IconName = keyof typeof PATHS;

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
  size?: number;
  title?: string;
}

export function Icon({ name, size = 16, title, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <path d={PATHS[name]} />
    </svg>
  );
}
