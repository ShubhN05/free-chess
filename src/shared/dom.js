// Small helper to build page elements. Strings always become plain text.
export function el(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === false || value === null || value === undefined) continue;
    if (name.startsWith('on') && typeof value === 'function') {
      element.addEventListener(name.slice(2), value);
    } else element.setAttribute(name, value === true ? '' : value);
  }
  element.append(...children.flat()
    .filter(child => child !== null && child !== undefined && child !== false));
  return element;
}
