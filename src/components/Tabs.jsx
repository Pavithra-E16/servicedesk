
export const Tabs = ({ tabs, value, onChange }) => (
  <div className="tabs" role="tablist">
    {tabs.filter(Boolean).map(([key, label]) => (
      <button key={key} type="button" role="tab" aria-selected={value === key} onClick={() => onChange(key)}>
        {label}
      </button>
    ))}
  </div>
);
