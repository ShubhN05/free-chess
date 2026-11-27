// Question boxes.
import { el } from './dom.js';
import { createPressGuard } from './press-guard.js';

// buttons: [{ label (text or element), value, primary, name }]
// Resolves once with a button's value, or dismissValue if closed another way.
// After close() it never resolves.
export function showDialog({
  title, message, buttons, dismissValue, dismissOnOutside = false, onCreate,
}) {
  let open = true;
  let settle;
  const result = new Promise(resolve => { settle = resolve; });
  const ready = createPressGuard();

  const choices = buttons.map(button => el('button', {
    type: 'button',
    class: button.primary ? 'btn main' : 'btn',
    'aria-label': button.name,
    // Focus starts on the safe choice, so Enter does no harm.
    autofocus: dismissValue !== undefined && button.value === dismissValue,
    onclick: () => { if (ready()) finish(button.value); },
  }, button.label));

  const dialog = el('dialog', { class: 'ask', 'aria-label': title },
    el('div', { class: 'ask-box' },
      el('h2', {}, title),
      el('p', {}, message),
      el('div', { class: 'ask-buttons' }, choices)));

  function close() {
    if (!open) return false;
    open = false;
    dialog.close();
    dialog.remove();
    return true;
  }

  function finish(value) {
    if (close()) settle(value);
  }

  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    finish(dismissValue);
  });
  // Some browsers close on a second Escape without a "cancel" we can stop.
  dialog.addEventListener('close', () => finish(dismissValue));

  if (dismissOnOutside) {
    // Only a press that both starts and ends outside the inner box counts.
    let pressed = false;
    dialog.addEventListener('pointerdown', event => { pressed = event.target === dialog; });
    dialog.addEventListener('pointerup', event => {
      if (pressed && event.target === dialog && ready()) finish(dismissValue);
      pressed = false;
    });
  }

  onCreate?.(dialog);
  document.body.append(dialog);
  dialog.showModal();
  return { result, close };
}
