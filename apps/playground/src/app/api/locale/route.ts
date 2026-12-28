import { type NextRequest, NextResponse } from 'next/server';

import { COOKIES, LOCALES } from '@/devtools/profiles';

/** Sets the playground's locale or opt-out cookies, then goes back where you were. */
export function GET(req: NextRequest) {
  const back = req.headers.get('referer') ?? '/';
  const res = NextResponse.redirect(back);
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
