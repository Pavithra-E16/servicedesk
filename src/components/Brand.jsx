import { APP_NAME } from '../constants';

/** CSS-drawn brand mark with the application name. */
export const Brand = ({ iconOnly }) => (
  <span className="brand">
    <span className="brand-mark" aria-hidden="true">SD</span>
    {!iconOnly && <span className="brand-name">{APP_NAME}</span>}
  </span>
);
