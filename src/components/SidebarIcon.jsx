// Small hand-written SVG shapes, so no icon library is needed.
const SHAPES = {
  dashboard: 'M3 3h8v10H3zM13 3h8v6h-8zM13 11h8v10h-8zM3 15h8v6H3z',
  building: 'M3 3h9v4h9v14H3zM5 6h2v2H5zM8 6h2v2H8zM5 10h2v2H5zM8 10h2v2H8zM5 14h2v2H5zM8 14h2v2H8zM12 9h7v10h-7zM14 11h3v2h-3zM14 15h3v2h-3z',
  users: 'M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM1 20v-3c0-2.5 4-4 7-4s7 1.5 7 4v3zM17 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 20v-3c0-1.5-.6-2.8-1.6-3.7C19 12.8 23 14.5 23 17v3z',
  user: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM3 22v-3c0-3 5-5 9-5s9 2 9 5v3z',
  ticket: 'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM8 8v2h8V8zM8 14v2h8v-2z',
  plus: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM11 7h2v4h4v2h-4v4h-2v-4H7v-2h4z',
  clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM11 7h2v4.6l3.5 3.5-1.4 1.4L11 12.4z',
  gear: 'M10 2h4l.5 2.7 1.7.7 2.3-1.6 2.8 2.8-1.6 2.3.7 1.7 2.6.4v4l-2.6.5-.7 1.7 1.6 2.3-2.8 2.8-2.3-1.6-1.7.7L14 22h-4l-.5-2.6-1.7-.7-2.3 1.6-2.8-2.8 1.6-2.3-.7-1.7L1 13v-2l2.6-.5.7-1.7-1.6-2.3 2.8-2.8 2.3 1.6 1.7-.7zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  chart: 'M3 3h18v18H3zM7 11h2v6H7zM11 7h2v10h-2zM15 14h2v3h-2z',
  shield: 'M12 2l8 3v6c0 5-3.4 9.5-8 11-4.6-1.5-8-6-8-11V5z',
  key: 'M7 7a5 5 0 0 1 4.9 4H22v4h-3v3h-3v-3h-4.1A5 5 0 1 1 7 7zM7 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
  list: 'M3 5h3v3H3zM8 5h13v3H8zM3 10.5h3v3H3zM8 10.5h13v3H8zM3 16h3v3H3zM8 16h13v3H8z',
  inbox: 'M3 3h18v18H3zM5 5v9h4a3 3 0 0 0 6 0h4V5z',
  check: 'M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
  warning: 'M12 2L1 21h22zM11 9h2v6h-2zM11 17h2v2h-2z',
  help: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM11 17h2v2h-2zM8 9a4 4 0 0 1 8 0c0 2.5-3 3-3 5.5h-2c0-3 3-3.5 3-5.5a2 2 0 0 0-4 0z',
  star: 'M12 2l3 6.3 7 .9-5.1 4.8 1.3 6.9L12 17.5l-6.2 3.4L7.1 14 2 9.2l7-.9z',
  bell: 'M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.500 2.500 0 0 0 12 22zM19 16v-5a7 7 0 0 0-5.5-6.8V3a1.5 1.5 0 0 0-3 0v1.2A7 7 0 0 0 5 11v5l-2 2v1h18v-1z',
  logout: 'M3 3h9v2H5v14h7v2H3zM16 7l5 5-5 5-1.4-1.4 2.6-2.6H9v-2h8.2l-2.6-2.6z',
  menu: 'M3 6h18v2H3zM3 11h18v2H3zM3 16h18v2H3z',
  down: 'M7.4 8.6L12 13.2l4.6-4.6L18 10l-6 6-6-6z',
  eye: 'M12 5C7 5 2.7 8.1 1 12c1.7 3.9 6 7 11 7s9.3-3.1 11-7c-1.7-3.9-6-7-11-7zM12 16.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  edit: 'M3 17.25V21h3.75L17.8 9.94l-3.75-3.75zM20.7 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75z',
  filter: 'M3 4h18l-7 8.5V20l-4-2v-5.5z',
  excel: 'M4 3h16v18H4zM6 5v3h5V5zM13 5v3h5V5zM6 10v3h5v-3zM13 10v3h5v-3zM6 15v3h5v-3zM13 15v3h5v-3z',
  pdf: 'M6 2h8l6 6v14H6zM13 3.5V9h5.5zM8 13h8v2H8zM8 17h8v2H8z',
  trash: 'M9 2h6l1 2h5v2H3V4h5zM5 8h14l-1 13H6zM9 10v9h2v-9zM13 10v9h2v-9z',
  power: 'M11 2h2v10h-2zM6.3 5.3l1.4 1.4A7 7 0 1 0 16.3 6.7l1.4-1.4A9 9 0 1 1 6.3 5.3z',
  back: 'M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z',
  bolt: 'M13 2L4 14h6l-1 8 9-12h-6z',
  lock: 'M6 10V8a6 6 0 1 1 12 0v2h1v12H5V10zM8 10h8V8a4 4 0 1 0-8 0zM11 14h2v4h-2z',
  support: 'M12 2a8 8 0 0 0-8 8v7a3 3 0 0 0 3 3h2v-8H6v-2a6 6 0 1 1 12 0v2h-3v8h4a3 3 0 0 0 3-3v-7a8 8 0 0 0-8-8z',
  up: 'M7.4 15.4L12 10.8l4.6 4.6L18 14l-6-6-6 6z',
};

export const SidebarIcon = ({ name, size = 18 }) => (
  <svg className="side-icon" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true">
    <path d={SHAPES[name]} />
  </svg>
);
