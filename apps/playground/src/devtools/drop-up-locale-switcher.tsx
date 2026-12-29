'use client';

import { useState } from 'react';

import { LOCALES } from './profiles';

/**
 * Stand-in for empatalk's `<LanguageSwitcher dropUp>`: a button whose menu is
 * `position: absolute; bottom: 100%` above it. If any ancestor inside the bar
 * clips overflow, the menu is cut off. Styled in a cascade layer, like
 * Tailwind 4 utilities, so an unlayered reset in the bar would override it.
 */
export function DropUpLocaleSwitcher({ locale }: { locale: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className='pg-dropup'>
      <button
        type='button'
        className='pg-dropup__button'
        aria-expanded={open}
        aria-haspopup='menu'
        onClick={() => setOpen((v) => !v)}
        data-testid='pg-dropup-button'
      >
        {locale.toUpperCase()} ▴
      </button>
      {open ? (
        <span
          className='pg-dropup__menu'
          role='menu'
          data-testid='pg-dropup-menu'
        >
          {LOCALES.map((l) => (
            <a
              key={l}
              role='menuitem'
              href={`/api/locale?to=${l}`}
              aria-current={l === locale ? 'true' : undefined}
            >
              {l === 'en' ? 'English' : 'Polski'}
            </a>
          ))}
        </span>
      ) : null}
    </span>
  );
}
