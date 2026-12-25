export function hasHorizontalOverflow(
  content: Pick<HTMLElement, 'clientWidth' | 'scrollWidth'> | null
) {
  return Boolean(content && content.scrollWidth > content.clientWidth + 1);
}
