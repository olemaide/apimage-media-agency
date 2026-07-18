import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export function middleware(request: NextRequest) {
  // On localhost Appwrite uses localStorage (not cookies), so the cookie check
  // below would always fail and cause a redirect loop. The dashboard layout
  // already handles client-side auth via account.get(). Once you deploy with a
  // custom domain (Appwrite switches to cookies), uncomment the block below.

  // const { pathname } = request.nextUrl
  // if (pathname.startsWith("/dashboard")) {
  //   const projectId = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID
  //   const sessionCookie = request.cookies.get(`a_session_${projectId}`)
  //   if (!sessionCookie?.value) {
  //     const loginUrl = new URL("/login", request.url)
  //     loginUrl.searchParams.set("redirect", pathname)
  //     return NextResponse.redirect(loginUrl)
  //   }
  // }

  return NextResponse.next()
}

export const config = {
  matcher: ["/dashboard/:path*"],
}
