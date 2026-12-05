import { SITE } from '../config';

/** Prefixes an internal path with the site's base path, e.g. "essays/x/" → "/muditsahni.com/essays/x/". */
export function url(path: string): string {
  const base = SITE.base.replace(/\/+$/, '');
  return `${base}/${path.replace(/^\/+/, '')}`;
}
