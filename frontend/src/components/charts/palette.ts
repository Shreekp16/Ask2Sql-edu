export const PALETTE = ['#1F9D78', '#2F6F8F', '#E8845A', '#9B8AD6', '#0F5E4A'];
export const PIE_COLORS = ['#1F9D78', '#FFD84D', '#2F6F8F', '#E8845A', '#8ADBC2', '#9B8AD6', '#0F5E4A'];
export const HIGHLIGHT = '#FFD84D';

export const tooltipProps = {
  contentStyle: {
    background: 'rgb(var(--surface))',
    border: '1px solid rgb(var(--line))',
    borderRadius: 12,
    boxShadow: 'none',
    fontSize: 13
  },
  labelStyle: { color: 'rgb(var(--ink))', fontWeight: 600 },
  itemStyle: { color: 'rgb(var(--muted))' }
};

export type Series = { name: string; data: Array<number | string> };

export const toRows = (labels: Array<string | number>, series: Series[]) =>
  labels.map((label, index) => {
    const row: Record<string, string | number> = { label };
    series.forEach((item) => {
      row[item.name] = Number(item.data[index] ?? 0);
    });
    return row;
  });
