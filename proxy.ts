import { NextRequest, NextResponse } from 'next/server';

// UX redirect only; the API enforces auth on every request.
export function proxy(req: NextRequest) {
  if (!req.cookies.has('velo_session')) return NextResponse.redirect(new URL('/login', req.url));
}

export const config = { matcher: ['/dashboard/:path*'] };
