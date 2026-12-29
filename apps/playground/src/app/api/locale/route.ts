import { type NextRequest, NextResponse } from 'next/server';

import { COOKIES, LOCALES } from '@/devtools/profiles';

/**
 * The page to go back to: the Referer's path when it is this origin, else `/`.
 * Never an absolute or protocol-relative URL from outside.
 */
function backPath(req: NextRequest): string {
  const referer = req.headers.get('referer');
  if (referer) {
    try {
      const url = new URL(referer);
      if (url.origin === req.nextUrl.origin && !url.pathname.startsWith('//')) {
        return `${url.pathname}${url.search}`;
      }
    } catch {
      // not a URL: fall through
    }
  }
  return '/';
}

/** Sets the playground's locale or opt-out cookies, then goes back where you were. */
export function GET(req: NextRequest) {
  const res = NextResponse.redirect(new URL(backPath(req), req.nextUrl));
  const to = req.nextUrl.searchParams.get('to');
  if (to && (LOCALES as readonly string[]).includes(to)) {
    res.cookies.set(COOKIES.LOCALE, to, { path: '/', maxAge: 31536000 });
  }
  const optout = req.nextUrl.searchParams.get('optout');
  if (optout === 'devtools_bar' || optout === 'dev-bar') {
    res.cookies.set(optout, 'off', { path: '/', maxAge: 31536000 });
  } else if (optout === 'clear') {
    res.cookies.delete('devtools_bar');
    res.cookies.delete('dev-bar');
  }
  return res;
}
