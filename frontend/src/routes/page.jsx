/** Pages are loaded when first visited, which keeps the first download small. */
export const page = (loader, props) => ({
  lazy: async () => {
    const { default: Page } = await loader();
    return { element: <Page {...props} /> };
  },
});
