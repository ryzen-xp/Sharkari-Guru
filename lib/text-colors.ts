export const TEXT_COLORS = [
  { name: 'Red', hex: '#b91c1c', className: 'text-red-700 dark:text-red-300' },
  { name: 'Orange', hex: '#c2410c', className: 'text-orange-700 dark:text-orange-300' },
  { name: 'Green', hex: '#15803d', className: 'text-green-700 dark:text-green-300' },
  { name: 'Blue', hex: '#1d4ed8', className: 'text-blue-700 dark:text-blue-300' },
  { name: 'Purple', hex: '#7e22ce', className: 'text-purple-700 dark:text-purple-300' },
] as const;

export function normalizeTextColor(value: string): string {
  if (/^#[\da-f]{6}$/i.test(value)) return value.toLowerCase();
  const rgb = value.match(/^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)$/);
  return rgb ? '#' + rgb.slice(1).map(part => Number(part).toString(16).padStart(2, '0')).join('') : '';
}
