import "server-only";
import sanitizeHtml from "sanitize-html";

// Article bodies are authored HTML. Whatever the backend holds, the admin only renders this allow-list: no scripts,
// no event handlers, no styles, links only to http(s) and mailto, always opened without a referrer.
const options: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "h2", "h3", "h4", "blockquote", "a", "img", "figure", "figcaption", "hr", "span", "div"],
  allowedAttributes: { a: ["href", "title"], img: ["src", "alt", "width", "height"], "*": ["dir", "lang"] },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: { img: ["http", "https"] },
  allowProtocolRelative: false,
  transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer nofollow", target: "_blank" }) },
  disallowedTagsMode: "discard",
};

export const cleanHtml = (html: string) => sanitizeHtml(html, options);
