// content/rose/*.html is imported as a string (see the webpack rule in next.config.mjs).
declare module "*.html" {
  const html: string;
  export default html;
}
