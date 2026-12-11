const groups = { public: new Set(), admin: new Set() };

/**
 * Pages are loaded when first visited, which keeps the first download small.
 * Router navigation waits for the page's code before it changes anything on screen, so the code of the
 * pages people are likely to open next is fetched quietly in advance (see preloadPages).
 */
export const page = (loader, props, group = 'public') => {
  groups[group].add(loader);
  return {
    lazy: async () => {
      const { default: Page } = await loader();
      return { element: <Page {...props} /> };
    },
  };
};

/** Downloads page code while the browser is idle. Skipped when the visitor has asked to save data. */
export function preloadPages(group = 'public') {
  if (navigator.connection?.saveData) return;
  const run = () => groups[group].forEach((loader) => loader().catch(() => {}));
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 1500);
}
