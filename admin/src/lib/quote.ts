// A page's text around the passage an answer rests on. The server sends the passage exactly as the page has it.
export function splitQuote(text: string, quote?: string | null): [string, string, string] {
  const at = quote ? text.indexOf(quote) : -1;
  return at < 0 || !quote ? [text, "", ""] : [text.slice(0, at), quote, text.slice(at + quote.length)];
}
