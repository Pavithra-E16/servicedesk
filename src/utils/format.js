import dayjs from 'dayjs';

export const formatDate = (value) => (value ? dayjs(value).format('DD MMM YYYY') : '—');
export const formatDateTime = (value) => (value ? dayjs(value).format('DD MMM YYYY, HH:mm') : '—');
export const label = (value) =>
  value
    ? value
        .toLowerCase()
        .split('_')
        .map((w) => w[0].toUpperCase() + w.slice(1))
        .join(' ')
    : '—';
export const formatSize = (bytes) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
/** Today's date in a project's time zone (the backend rejects future dates in that zone). */
export const todayIn = (timeZone) => new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date());
