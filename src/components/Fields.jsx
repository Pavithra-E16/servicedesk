
/** Read-only label and value pairs. */
export const Fields = ({ items }) => (
  <dl className="fields">
    {items.map(([name, value]) => (
      <div key={name}>
        <dt>{name}</dt>
        <dd>{value ?? '—'}</dd>
      </div>
    ))}
  </dl>
);
