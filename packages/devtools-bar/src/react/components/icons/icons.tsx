import type { SVGProps } from 'react';

/**
 * Inline icons, so the package has no icon-library peer dependency (the
 * three apps use react-icons, lucide-react and @radix-ui/react-icons).
 * 24×24 stroke paths, sized by CSS (`.dtb-icon`), always decorative.
 */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const make = (paths: string[], filled = false) => {
  const Icon = ({ size = 12, className, ...rest }: IconProps) => (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={2}
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      focusable='false'
      className={`dtb-icon${className ? ` ${className}` : ''}`}
      {...rest}
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
  return Icon;
};

export const IconChevronDown = make(['m6 9 6 6 6-6']);
export const IconChevronUp = make(['m18 15-6-6-6 6']);
export const IconChevronLeft = make(['m15 18-6-6 6-6']);
export const IconChevronRight = make(['m9 18 6-6-6-6']);
export const IconMore = make(
  [
    'M5 10a2 2 0 1 1 0 4a2 2 0 1 1 0-4z',
    'M12 10a2 2 0 1 1 0 4a2 2 0 1 1 0-4z',
    'M19 10a2 2 0 1 1 0 4a2 2 0 1 1 0-4z',
  ],
  true
);
export const IconWrench = make([
  'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z',
]);
export const IconClose = make(['M18 6 6 18', 'm6 6 12 12']);
export const IconActivity = make(['M22 12h-4l-3 9L9 3l-3 9H2']);
export const IconCopy = make([
  'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2',
  'M15 2H9a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V3a1 1 0 0 0-1-1z',
]);
export const IconTrash = make([
  'M3 6h18',
  'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6',
  'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
]);
export const IconArrowRight = make(['M5 12h14', 'm12 5 7 7-7 7']);
export const IconDownload = make([
  'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4',
  'm7 10 5 5 5-5',
  'M12 15V3',
]);
export const IconRotateCcw = make([
  'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8',
  'M3 3v5h5',
]);
export const IconPlay = make(['M6 3l14 9-14 9V3z'], true);
export const IconSquare = make(['M5 5h14v14H5z'], true);
export const IconExternal = make([
  'M15 3h6v6',
  'M10 14 21 3',
  'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
]);
