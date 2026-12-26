// "next dev" compiles a page when it is first opened, which makes every first
// click slow. This opens each page once in the background after the start.
// A production build is compiled in advance and skips this.
const PAGES = [
  "/login",
  "/",
  "/projects",
  "/projects/warm-up",
  "/tasks",
  "/calendar",
  "/inbox",
  "/members",
  "/reports",
  "/settings",
  "/register",
];

async function warmUp() {
  const origin = `http://localhost:${process.env.PORT || 3000}`;

  // One at a time, so that a page someone opens meanwhile is not held up.
  for (const page of PAGES) {
    try {
      await (await fetch(origin + page)).text();
    } catch {
      // The page is then compiled when it is opened, as usual.
    }
  }
}

export function register() {
  if (process.env.NODE_ENV !== "development" || process.env.NEXT_RUNTIME !== "nodejs") return;

  // Not awaited: the server only answers once this function has returned.
  setTimeout(warmUp, 1000);
}
