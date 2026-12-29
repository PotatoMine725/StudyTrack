import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { authCookieOptions } from "@/lib/supabase/auth-cookies";
import { getSupabaseConfig } from "@/lib/supabase/config";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (request.cookies.getAll().some(({ name }) =>
    name === authCookieOptions.name || name.startsWith(`${authCookieOptions.name}.`))) {
    try {
      const { url, publishableKey } = getSupabaseConfig();
      const supabase = createServerClient(url, publishableKey, {
        cookieOptions: authCookieOptions,
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (cookies, headers) => {
            for (const { name, value } of cookies) request.cookies.set(name, value);
            const refreshedResponse = NextResponse.next({ request });
            for (const cookie of response.cookies.getAll()) refreshedResponse.cookies.set(cookie);
            for (const { name, value, options } of cookies) refreshedResponse.cookies.set(name, value, options);
            for (const [name, value] of Object.entries(headers)) refreshedResponse.headers.set(name, value);
            response = refreshedResponse;
          },
        },
      });
      await supabase.auth.getClaims();
    } catch {
      // Protected entry points still verify identity and fail closed.
    }
  }

  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/login", "/dashboard/:path*", "/settings/:path*", "/semesters/:path*", "/courses/:path*", "/assignments/:path*", "/calendar/:path*"],
};
