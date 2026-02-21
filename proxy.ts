import {
  convexAuthNextjsMiddleware,
  createRouteMatcher,
  nextjsMiddlewareRedirect,
} from "@convex-dev/auth/nextjs/server";

const isSignInPage = createRouteMatcher(["/signin"]);
const isProtectedRoute = createRouteMatcher([
  "/",
  "/server",
  "/campaigns",
  "/campaigns/(.*)",
  "/character/(.*)",
  "/objects",
  "/objects/(.*)",
  "/graveyard",
]);
const isJoinPage = createRouteMatcher(["/join/(.*)"]);

export default convexAuthNextjsMiddleware(async (request, { convexAuth }) => {
  const isAuthenticated = await convexAuth.isAuthenticated();

  if (isSignInPage(request) && isAuthenticated) {
    return nextjsMiddlewareRedirect(request, "/");
  }

  if (isProtectedRoute(request) && !isAuthenticated) {
    return nextjsMiddlewareRedirect(request, "/signin");
  }

  // Join pages need special handling - redirect to signin with return URL
  if (isJoinPage(request) && !isAuthenticated) {
    const url = new URL(request.url);
    return nextjsMiddlewareRedirect(
      request,
      `/signin?returnUrl=${encodeURIComponent(url.pathname)}`
    );
  }
});

export const config = {
  // The following matcher runs middleware on all routes
  // except static assets.
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};
