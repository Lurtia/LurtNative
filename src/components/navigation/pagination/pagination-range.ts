export type PaginationGap = 'start-gap' | 'end-gap';

const span = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);

/**
 * What the slots of a pager show: the first and last page, a window around the
 * current one, and a gap for whatever is skipped. The number of slots depends
 * only on `count` and `siblingCount`, never on the page, so the pager keeps its
 * width: near an end it shows more numbers instead of a second gap.
 */
export function paginationRange(
  page: number,
  count: number,
  siblingCount = 1,
): (number | PaginationGap)[] {
  // First, last, two gaps, the current page and its siblings.
  const slots = 2 * siblingCount + 5;
  if (count <= slots) return span(1, count);
  const run = slots - 2;
  if (page < run) return [...span(1, run), 'end-gap', count];
  if (page > count - run + 1) return [1, 'start-gap', ...span(count - run + 1, count)];
  const from = page - siblingCount;
  const to = page + siblingCount;
  // A gap never stands for a single page; this can only happen with no siblings.
  return [
    1,
    from === 3 ? 2 : 'start-gap',
    ...span(from, to),
    to === count - 2 ? count - 1 : 'end-gap',
    count,
  ];
}
