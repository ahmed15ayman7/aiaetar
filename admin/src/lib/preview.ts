// Which links open in the viewer instead of leaving the page: the backend's files and the PDFs it prints. Everything
// else under /api/backend (Excel sheets, QR images) stays a plain download.
export const previewable = (pathname: string) => /^\/api\/backend\/(files\/[^/]+|.+\/(pdf|report|minutes|file))$/.test(pathname);

// The name the server gave the file: the UTF-8 form when there is one (Arabic names), or the plain one.
export function fileName(disposition: string | null) {
  const encoded = disposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  if (encoded) {
    try {
      return decodeURIComponent(encoded);
    } catch {} // a broken escape: the plain name still says enough
  }
  return disposition?.match(/filename="?([^";]+)/i)?.[1] ?? null;
}

// The pages facing the reader after `turned` leaves: the cover alone, then two by two; one by one on a narrow screen.
export const facing = (turned: number, double: boolean, pages: number) =>
  (double ? [turned * 2, turned * 2 + 1] : [turned + 1]).filter((n) => n >= 1 && n <= pages);
