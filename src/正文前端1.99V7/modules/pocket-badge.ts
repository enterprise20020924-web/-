const foils = [
  { '--tint': '#96e2e3', '--flare': '#339599', '--shade': '#245465' },
  { '--tint': '#ffdb98', '--flare': '#c8944f', '--shade': '#755136' },
  { '--tint': '#cfc0ff', '--flare': '#8d85d5', '--shade': '#50467a' },
  { '--tint': '#ffbfd2', '--flare': '#c27499', '--shade': '#77425e' },
  { '--tint': '#a1d6ff', '--flare': '#629ddd', '--shade': '#345588' },
];

// The colour stays with the affiliation when the roster is filtered or reordered.
export function pocketBadge(affiliation: string) {
  let key = 0;
  for (const letter of affiliation) key += letter.charCodeAt(0);
  return foils[key % foils.length];
}
