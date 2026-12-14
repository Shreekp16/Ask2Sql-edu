import { ColumnDefinition, DSLNode, TabEntry } from './DSLParser';

export const isDSLNode = (node: DSLNode | ColumnDefinition | TabEntry): node is DSLNode =>
  typeof node === 'object' && 'type' in node && node.type !== 'Column';

/** A Card made of [title text, value text, metric tag] is how the backend sends a KPI. */
export const isKpiCard = (node: DSLNode): boolean => {
  if (node.type !== 'Card') return false;
  const kids = (node.children ?? []).filter(isDSLNode);
  return kids.length === 3 && kids[0].type === 'TextContent' && kids[1].type === 'TextContent' && kids[2].type === 'Tag';
};

/** Tables and tabs need room, so they get the wide column. */
export const isWide = (node: DSLNode): boolean =>
  node.type === 'Table' ||
  node.type === 'Tabs' ||
  (node.type === 'Card' && (node.children ?? []).some((child) => isDSLNode(child) && isWide(child)));
