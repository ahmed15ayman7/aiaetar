export const Key = ({ items }: { items: [string, string][] }) => (
  <div className="chart-key">{items.map(([cls, label]) => <span key={cls}><i className={cls} />{label}</span>)}</div>
);
