import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

console.log("Middleware file loaded!");

function isPublicPath(pathname: string) {
  if (pathname === "/") return true;
  if (pathname.startsWith("/api/health")) return true;
  if (pathname.startsWith("/api/analysis")) return true;
  if (pathname.startsWith("/api")) return false;

  // Next internals / static
  if (pathname.startsWith("/_next")) return true;
  if (pathname.startsWith("/favicon")) return true;
  if (pathname.startsWith("/robots")) return true;
  if (pathname.startsWith("/sitemap")) return true;
  return false;
}

export async function middleware(req: NextRequest) {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  const res = NextResponse.next({
    request: {
      headers: req.headers,
    },
  });

  if (!url || !anonKey) return res;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return req.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          res.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = req.nextUrl.pathname;
  // DEBUG LOG
  console.log(`[Middleware] Path: ${pathname}, Unlocked: ${req.cookies.get("lince-unlocked")?.value}, Disguise: ${req.cookies.get("lince-disguise-enabled")?.value}`);

  const disguiseCookie = req.cookies.get("lince-disguise-enabled")?.value;
  const isDisguiseEnabled = disguiseCookie !== "0"; // Default to TRUE (Enabled)

  // Handle Root Path ("/") - Calculator vs Landing
  if (pathname === "/") {
    if (!isDisguiseEnabled) {
      // If disguise is DISABLED, Root redirects to core app
      if (user) {
        return NextResponse.redirect(new URL("/dashboard", req.url));
      } else {
        return NextResponse.redirect(new URL("/intro", req.url));
      }
    }
    // If disguise is ENABLED, Root is Calculator (Allow)
  }

  if (!isPublicPath(pathname)) {
    // 1. Check Stealth Mode (Unlock Cookie) - Only if Disguise is ON
    if (isDisguiseEnabled) {
      const isUnlocked = req.cookies.get("lince-unlocked")?.value === "true";

      // If not unlocked and trying to access anything other than root, redirect to calculator
      if (!isUnlocked && pathname !== "/") {
        return NextResponse.redirect(new URL("/", req.url));
      }
    }

    // 2. Check Authentication (Supabase)
    if (!user && pathname !== "/" && !pathname.startsWith("/intro")) {
      // If unlocked but not logged in, allow /intro (Login Page)
      // If trying to access dashboard without login, redirect to /intro
      const redirectUrl = req.nextUrl.clone();
      redirectUrl.pathname = "/intro";
      redirectUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(redirectUrl);
    }
  }

  return res;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
