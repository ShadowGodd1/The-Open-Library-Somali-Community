/**
 * True for static-only builds (for example the Vercel/Cloudflare Pages mirror)
 * where the Node API is not hosted alongside the frontend. In static mode the app
 * must not point downloads or proxied PDFs at /api/* routes.
 */
export const IS_STATIC_DEPLOYMENT = import.meta.env.VITE_STATIC_MODE === "1";
