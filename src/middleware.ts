import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

// Di belakang proxy HTTPS, req.url berisi alamat internal (localhost:3000), jadi alamat yang
// dibuka pengguna diambil dari header proxy.
function redirectTo(path: string, req: NextRequest) {
  const url = new URL(path, req.url);
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0];
  return NextResponse.redirect(host ? new URL(path, `${proto ?? url.protocol.replace(":", "")}://${host}`) : url);
}

// Pemeriksaan awal: tanpa sesi valid, semua halaman dialihkan ke /login.
// Hak akses per role tetap dicek lagi di server (requireUser).
export async function middleware(req: NextRequest) {
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const isLogin = req.nextUrl.pathname.startsWith("/login");
  if (!session && !isLogin) return redirectTo("/login", req);
  if (session && isLogin) return redirectTo("/", req);
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/|manifest.webmanifest|.*\\.(?:png|ico|svg|jpg|webp)$).*)"],
};
