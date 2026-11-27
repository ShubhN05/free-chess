// Moving between pages with the part of the address after "#".
const PAGES = ['play', 'game'];

export function routeName(hash) {
  return PAGES.find(name => hash === '#/' + name) ?? 'home';
}

// Each page is (root, context) => cleanup. The old page cleans up first.
export function createRouter(root, screens, context) {
  let cleanup = null;

  context.go = name => {
    location.hash = name === 'home' ? '#/' : '#/' + name;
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
