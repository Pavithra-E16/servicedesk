// API base URL for each environment. Change the staging and production URLs here.
export const API_BASE_URLS = {
  development: "http://150.241.246.34:8500/api",
  staging: "https://your-staging-api-url",
  production: "http://150.241.246.34:8500/api",
};

// "npm run dev" is development, "npm run build:stage" is staging, "npm run build" is production.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ??
  API_BASE_URLS[import.meta.env.MODE] ??
  API_BASE_URLS.development;
