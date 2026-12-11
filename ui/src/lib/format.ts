export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });

export const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export const firstName = (name: string) => name.split(' ')[0] ?? name;

export const percent = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 100) : 0;

export const formatMb = (mb: number) => (mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(mb * 1024)} KB`);

export const humanize = (value: string) => {
  const text = value.replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Next reset boundary for a quota period (calendar based, platform time zone assumed local). */
export const resetLabel = (period: 'day' | 'week' | 'month') => {
  const now = new Date();
  if (period === 'day') {
    const d = new Date(now);
    d.setDate(d.getDate() + 1);
    d.setHours(0, 0, 0, 0);
    return `Resets ${formatDate(d.toISOString())}`;
  }
  if (period === 'week') {
    const d = new Date(now);
    const add = ((8 - d.getDay()) % 7) || 7;
    d.setDate(d.getDate() + add);
    d.setHours(0, 0, 0, 0);
    return `Resets ${formatDate(d.toISOString())}`;
  }
  const d = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return `Resets ${formatDate(d.toISOString())}`;
};
