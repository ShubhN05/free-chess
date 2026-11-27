// Moving between pages with the part of the address after "#".
const PAGES = ['play', 'game'];

export function routeName(hash) {
  return PAGES.find(name => hash === '#/' + name) ?? 'home';
}

// Each page is (root, context) => cleanup. The old page cleans up first.
export function createRouter(root, screens, context) {
  let cleanup = null;

  // `replace` is for redirects, so the Back button does not land on them again.
  context.go = (name, { replace = false } = {}) => {
    const address = name === 'home' ? '#/' : '#/' + name;
    if (replace) location.replace(address);
    else location.hash = address;
  };

  function show() {
    cleanup?.();
    root.replaceChildren();
    cleanup = screens[routeName(location.hash)](root, context) ?? null;
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', show);
  show();
}
