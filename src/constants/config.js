// API base URL for each environment. The backend runs under the /sconex-service-desk context path.
// servicedesk.sconexsoft.com is the allowed origin (http and https) in the backend CORS list.
const BACKEND =
  "https://servicedesk-api.sconexsoft.com/sconex-service-desk/api/";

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
