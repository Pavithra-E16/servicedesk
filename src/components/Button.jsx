import { Link } from 'react-router-dom';

/** Simple Unicode symbols; decorative, so hidden from screen readers. */
export const Icon = ({ symbol }) => (
  <span className="icon" aria-hidden="true">
    {symbol}
  </span>
);

export function Button({ variant, icon, to, children, className = '', ...props }) {
  const classes = `btn ${variant ? `btn-${variant}` : ''} ${className}`;
  const content = (
    <>
      {icon && <Icon symbol={icon} />}
      {children}
    </>
  );
  if (to) {
    return (
      <Link className={classes} to={to} {...props}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" className={classes} {...props}>
      {content}
    </button>
  );
}

export const IconButton = ({ label, symbol, children, className = '', ...props }) => (
  <button type="button" className={`btn-icon ${className}`} aria-label={label} title={label} {...props}>
    <span aria-hidden="true">{symbol}</span>
    {children}
  </button>
);
