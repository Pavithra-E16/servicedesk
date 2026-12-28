// API base URL for each environment. The backend runs under the /sconex-service-desk context path
// and is served over https at this domain, so the Vercel (https) site can call it directly.
const BACKEND = "https://cvvrsrailway-api-dev.sconexsoft.com/sconex-service-desk/api";

export const API_BASE_URLS = {
  development: BACKEND,
  staging: "https://your-staging-api-url",
  production: BACKEND,
};

// "npm run dev" is development, "npm run build:stage" is staging, "npm run build" is production.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ??
  API_BASE_URLS[import.meta.env.MODE] ??
  API_BASE_URLS.development;
