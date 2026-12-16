type ActiveLinkOptions = {
  /** Only the page itself, not its sub pages (e.g. the admin dashboard) */
  exact?: boolean;
};

/**
 * Whether a navigation link belongs to the current page. Pure, so the server render and the
 * browser compute the same answer from the same pathname.
 * "/" only matches itself (every path starts with "/"); other links also match their sub pages:
 * "/admin" matches "/admin/orders/123", but never "/administrator".
 */
export function isActiveLink(pathname: string, href: string, { exact = false }: ActiveLinkOptions = {}) {
  if (pathname === href) return true;
  if (exact || href === "/") return false;
  return pathname.startsWith(`${href}/`);
}

/** aria-current: "page" on the page itself, "true" on a sub page of the link's section */
export function ariaCurrent(pathname: string, href: string, options?: ActiveLinkOptions) {
  if (pathname === href) return "page" as const;
  return isActiveLink(pathname, href, options) ? ("true" as const) : undefined;
}
