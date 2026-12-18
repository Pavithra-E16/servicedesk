import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
// Pages are lazy-loaded and transformed on first use, so allow for a slow first render.
configure({ asyncUtilTimeout: 45000 });
afterEach(() => {
  cleanup();
  sessionStorage.clear();
  localStorage.clear();
});
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
// jsdom has no layout; behave like a desktop screen so the sidebar is open.
window.matchMedia = (query) => ({
  matches: query.includes('min-width'),
  media: query,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false,
});
