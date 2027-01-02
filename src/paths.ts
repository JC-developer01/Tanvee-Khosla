// Addresses inside the site. They keep working if the site is published in a subfolder.
export type Page = 'home' | 'story' | 'basics' | 'sheet' | 'help' | 'privacy' | 'contact' | 'app' | 'lost';
export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const to = (page: Page) => (page === 'home' ? base : `${base}${page}/`);
