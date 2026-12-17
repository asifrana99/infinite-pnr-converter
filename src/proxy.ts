import { NextResponse, type NextRequest } from "next/server";
import { routeDecision } from "@/lib/routing";

export function proxy(request: NextRequest) {
  const d = routeDecision(request.nextUrl.pathname);
  if (d.action === "redirect") {
    const url = request.nextUrl.clone();
    url.pathname = d.to;
    return NextResponse.redirect(url, 308);
  }
  // A path with no route renders app/not-found.tsx with a real 404 status.
  // Hotels have their own message: /hotel/unavailable is prerendered as a 404.
  if (d.action === "not-found") {
    const to = request.nextUrl.pathname.startsWith("/hotel/") ? "/hotel/unavailable" : "/_unknown-code";
    return NextResponse.rewrite(new URL(to, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/airline/:code*", "/airport/:code*", "/country/:slug*", "/hotel/:slug*"],
};
