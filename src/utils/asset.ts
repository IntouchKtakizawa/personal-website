/**
 * URL for a file in public/, relative to the site's base path.
 * Vercel serves the site at "/", GitHub Pages at "/personal-website/"
 * (set with BASE_PATH at build time), so public files must never be
 * referenced with a bare leading slash.
 */
export function asset(path: string): string {
  return import.meta.env.BASE_URL + path.replace(/^\/+/, "");
}
