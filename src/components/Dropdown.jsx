import { useEffect, useRef, useState } from 'react';

/** A button that opens a menu. `children` receives a close function. */
export function Dropdown({ trigger, title, children }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e) => !root.current.contains(e.target) && setOpen(false);
    const escape = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  return (
    <div className="dropdown" ref={root}>
      {trigger({ onClick: () => setOpen((o) => !o), 'aria-haspopup': 'menu', 'aria-expanded': open })}
      {open && (
        <div className="menu" role="menu">
          {title && <div className="menu-title">{title}</div>}
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export const MenuItem = ({ onClick, children }) => (
  <button type="button" role="menuitem" className="menu-item" onClick={onClick}>
    {children}
  </button>
);
