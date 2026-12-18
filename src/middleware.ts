import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

// Pemeriksaan awal: tanpa sesi valid, semua halaman dialihkan ke /login.
// Hak akses per role tetap dicek lagi di server (requireUser).
export async function middleware(req: NextRequest) {
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const isLogin = req.nextUrl.pathname.startsWith("/login");
  if (!session && !isLogin) return NextResponse.redirect(new URL("/login", req.url));
  if (session && isLogin) return NextResponse.redirect(new URL("/", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/|manifest.webmanifest|.*\\.(?:png|ico|svg|jpg|webp)$).*)"],
};
