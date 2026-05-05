import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { JWT } from "next-auth/jwt";

export default withAuth(
  function middleware(req: NextRequest & { nextauth: { token: JWT | null } }) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth.token;

    // Se está autenticado mas é primeiro login, redireciona para troca de senha
    if (token?.primeiroLogin && pathname !== "/primeiro-acesso" && !pathname.startsWith("/api")) {
      return NextResponse.redirect(new URL("/primeiro-acesso", req.url));
    }

    // Rotas /admin/* exigem role ADMIN
    if (pathname.startsWith("/admin") && token?.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/pdv", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized({ token }) {
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: ["/admin/:path*", "/pdv/:path*", "/cozinha/:path*", "/primeiro-acesso"],
};
