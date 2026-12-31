/**
 * Grid classes for n cards in at most `cols` columns. The parent must be a container (class "@container"):
 * the number of columns follows the room the cards really have, not the width of the screen, because the
 * lesson shares the screen with two side panels. No card is left alone on the last row: 4 cards become
 * 2 + 2 instead of 3 + 1, and 5 cards become 3 + 2 with a last row as wide as the first.
 */
export function balancedGrid(n: number, cols: 2 | 3 | 4) {
  const two = "@xl:grid-cols-2";
  // In two columns, an odd last card takes the whole row.
  const oddLast = "@xl:@max-3xl:[&>*:last-child:nth-child(odd)]:col-span-2";
  if (n <= 1) return "";
  if (cols === 2 || n === 2) return n % 2 ? `${two} @xl:[&>*:last-child]:col-span-2` : two;
  if (cols === 4 && n % 4 === 0) return `${two} @5xl:grid-cols-4`;
  if (n === 4) return two;
  if (n % 3 === 0) return `${two} ${oddLast} @3xl:grid-cols-3`;
  // Rows of three, then one row of two (n = 5, 8) or two rows of two (n = 7, 10).
  const wide = n % 3 === 2 ? "@3xl:[&>*:nth-last-child(-n+2)]:col-span-3" : "@3xl:[&>*:nth-last-child(-n+4)]:col-span-3";
  return `${two} ${oddLast} @3xl:grid-cols-6 @3xl:[&>*]:col-span-2 ${wide}`;
}
