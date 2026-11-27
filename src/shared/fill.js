// Puts values into a sentence: fill('{n} moves', { n: 2 }).
export const fill = (template, values) =>
  template.replace(/\{(\w+)\}/g, (_, name) => values[name]);
