// A row of buttons that changes while someone is using the keyboard.

// A button that cannot be used now stays focusable, so the focus is not thrown away.
export const setUsable = (button, usable) =>
  button.setAttribute('aria-disabled', String(!usable));

const isUsable = button => button.getAttribute('aria-disabled') !== 'true';

// Puts `buttons` in the row. If the focus was in the row, it stays there.
export function setRow(row, buttons, focused = document.activeElement) {
  const inside = row.contains(focused);
  row.replaceChildren(...buttons);
  if (!inside) return;
  const next = buttons.includes(focused)
    ? focused
    : buttons.find(b => b.classList.contains('main') && isUsable(b)) ?? buttons.find(isUsable);
  next?.focus();
}
