import "server-only";
import sanitizeHtml from "sanitize-html";

// Article bodies are authored HTML. Whatever the backend holds, the admin only renders this allow-list: no scripts,
// no event handlers, only the text styles the editor writes (colour, font, size, alignment), links only to http(s) and mailto, always opened without a referrer.
const options: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "h2", "h3", "h4", "blockquote", "a", "img", "figure", "figcaption", "hr", "span", "div"],
  allowedAttributes: { a: ["href", "title"], img: ["src", "alt", "width", "height"], "*": ["dir", "lang", "style"] },
  // Each value is matched whole, so a url() or expression() never fits; same property list as the backend's ArticleHtml.
  allowedStyles: {
    "*": {
      color: [/^(?!.*(url|expression))[#\w(),.\s%-]+$/i],
      "background-color": [/^(?!.*(url|expression))[#\w(),.\s%-]+$/i],
      "font-size": [/^[\d.]+(px|pt|em|rem|%)$|^[a-z-]+$/],
      "font-family": [/^[\w\s,"'-]+$/],
      "font-weight": [/^(normal|bold|bolder|lighter|\d{3})$/],
      "font-style": [/^(normal|italic|oblique)$/],
      "text-decoration": [/^[a-z\s-]+$/],
      "text-decoration-line": [/^[a-z\s-]+$/],
      "text-align": [/^(left|right|center|justify|start|end)$/],
    },
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: { img: ["http", "https"] },
  allowProtocolRelative: false,
  transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer nofollow", target: "_blank" }) },
  disallowedTagsMode: "discard",
};

export const cleanHtml = (html: string) => sanitizeHtml(html, options);
