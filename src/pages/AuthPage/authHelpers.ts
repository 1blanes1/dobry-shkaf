/** Приводит номер к формату сервера +7XXXXXXXXXX: «8 (900) 123-45-67» → «+79001234567» */
export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, '');

  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    return `+7${digits.slice(1)}`;
  }

  if (digits.length === 10) {
    return `+7${digits}`;
  }

  return value.trim();
}

/** Куда вернуть после входа: только внутренние адреса сайта */
export function safeNext(next: string | null): string {
  if (next && next.startsWith('/') && !next.startsWith('//')) {
    return next;
  }

  return '/';
}
