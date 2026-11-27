// Choices made before a game. No screen code here.
export function resolveColour(choice, random = Math.random) {
  if (choice === 'w' || choice === 'b') return choice;
  return random() < 0.5 ? 'w' : 'b';
}
