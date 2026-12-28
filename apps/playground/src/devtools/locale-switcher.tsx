import { LOCALES } from './profiles';

/**
 * Stand-in for youdesc's/empatalk's server-rendered language switcher: a
 * server component, so it reaches the bar as a pre-rendered slot.
 */
export function LocaleSwitcher({ locale }: { locale: string }) {
  return (
    <span className='pg-locale' aria-label='Language'>
      {LOCALES.map((l) => (
        <a
          key={l}
          href={`/api/locale?to=${l}`}
          aria-current={l === locale ? 'true' : undefined}
        >
          {l}
        </a>
      ))}
    </span>
  );
}
