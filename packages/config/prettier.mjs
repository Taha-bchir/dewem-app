// Shared Prettier settings. Versions are pinned exactly in package.json so every
// machine, editor and CI run formats the same way.
export default {
  semi: true,
  singleQuote: true,
  endOfLine: 'lf',
  plugins: ['prettier-plugin-tailwindcss'],
};
