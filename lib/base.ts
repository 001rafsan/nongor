/** The folder the site lives in, for example "/mohona-bangladesh" on GitHub Pages. Empty everywhere else.
 *  Next puts it in front of links by itself; pictures and plain addresses need it by hand. */
export const base = process.env.NEXT_PUBLIC_BASE ?? "";
/** The full address of a page as a visitor would type it. GitHub Pages wants the slash at the end. */
export const typed = (path: string) => base + path + (base && !path.endsWith("/") ? "/" : "");
