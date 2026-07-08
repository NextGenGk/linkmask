import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Public: the landing page, short-link visits (anyone can click a link),
// and Clerk's own sign-in/sign-up pages.
const isPublicRoute = createRouteMatcher([
  "/",
  "/s/(.*)",
  "/sign-in(.*)",
  "/sign-up(.*)",
]);

export default clerkMiddleware((auth, req) => {
  if (!isPublicRoute(req)) {
    auth().protect();
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
