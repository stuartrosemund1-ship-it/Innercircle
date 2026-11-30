export const SOCIAL_PLATFORMS = ['instagram', 'facebook', 'tiktok', 'linkedin', 'youtube', 'x', 'website'] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];
export type SocialLinks = Partial<Record<SocialPlatform, string>>;

const OFFICIAL: Record<Exclude<SocialPlatform, 'website'>, string[]> = {
  instagram: ['instagram.com'],
  facebook: ['facebook.com', 'fb.com'],
  tiktok: ['tiktok.com'],
  linkedin: ['linkedin.com'],
  youtube: ['youtube.com', 'youtu.be'],
  x: ['x.com', 'twitter.com'],
};

const LABELS: Record<SocialPlatform, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
  x: 'X',
  website: 'Website',
};

export function socialLabel(platform: SocialPlatform): string {
  return LABELS[platform];
}

function hostName(url: URL): string {
  return url.hostname.toLowerCase().replace(/^www\./, '');
}

function isOfficial(host: string, domains: string[]): boolean {
  return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function handleUrl(platform: Exclude<SocialPlatform, 'website'>, handle: string): string {
  const name = handle.replace(/^@/, '');
  if (platform === 'instagram') return `https://www.instagram.com/${name}`;
  if (platform === 'facebook') return `https://www.facebook.com/${name}`;
  if (platform === 'tiktok') return `https://www.tiktok.com/@${name}`;
  if (platform === 'linkedin') return `https://www.linkedin.com/in/${name}`;
  if (platform === 'youtube') return `https://www.youtube.com/@${name}`;
  return `https://x.com/${name}`;
}

function canonical(platform: Exclude<SocialPlatform, 'website'>, url: URL): string {
  const host = hostName(url);
  const path = `${url.pathname}${url.search}`;
  if (platform === 'youtube' && (host === 'youtu.be' || host.endsWith('.youtu.be'))) {
    const id = url.pathname.replace(/^\//, '').split('/')[0];
    if (!id) throw new Error('Enter a YouTube video or channel.');
    return `https://www.youtube.com/watch?v=${id}`;
  }
  if (platform === 'x') return `https://x.com${url.pathname === '/' ? '' : url.pathname}`;
  if (platform === 'facebook') return `https://www.facebook.com${url.pathname === '/' ? '' : url.pathname}`;
  if (platform === 'instagram') return `https://www.instagram.com${url.pathname === '/' ? '' : url.pathname}`;
  if (platform === 'tiktok') return `https://www.tiktok.com${url.pathname === '/' ? '' : url.pathname}`;
  if (platform === 'linkedin') return `https://www.linkedin.com${url.pathname === '/' ? '' : url.pathname}`;
  return `https://www.youtube.com${path.startsWith('/') ? path : `/${path}`}`;
}

export function normalizeSocialValue(platform: SocialPlatform, raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  if (/[\s]/.test(value) && !value.includes('://')) throw new Error(`Enter a valid ${LABELS[platform]} link.`);
  if (/^(javascript|data|file|blob|vbscript|about|intent):/i.test(value)) {
    throw new Error('Only https links are allowed.');
  }
  const looksLikeUrl = /^[a-z][a-z0-9+.-]*:/i.test(value) || value.includes('/') || value.includes('.');
  if (!looksLikeUrl) {
    if (platform === 'website') throw new Error('Enter a full website address.');
    const handle = value.replace(/^@/, '');
    if (!/^[A-Za-z0-9._-]{1,80}$/.test(handle)) throw new Error(`Enter a valid ${LABELS[platform]} handle.`);
    return handleUrl(platform, handle);
  }
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new Error(`Enter a valid ${LABELS[platform]} link.`);
  }
  if (url.username || url.password) throw new Error('Only https links are allowed.');
  if (url.protocol === 'http:') url = new URL(`https://${url.host}${url.pathname}${url.search}${url.hash}`);
  if (url.protocol !== 'https:') throw new Error('Only https links are allowed.');
  if (platform === 'website') {
    if (!hostName(url).includes('.')) throw new Error('Enter a full website address.');
    return url.toString();
  }
  const host = hostName(url);
  if (!isOfficial(host, OFFICIAL[platform])) throw new Error(`${LABELS[platform]} links must use the official site.`);
  if (url.pathname === '/' || url.pathname === '') throw new Error(`Enter a ${LABELS[platform]} profile, not just the homepage.`);
  return canonical(platform, url);
}

export function normalizeSocialLinks(input: Partial<Record<SocialPlatform, string>>): SocialLinks {
  const links: SocialLinks = {};
  for (const platform of SOCIAL_PLATFORMS) {
    const raw = input[platform];
    if (raw == null || raw.trim() === '') continue;
    const next = normalizeSocialValue(platform, raw);
    if (next) links[platform] = next;
  }
  return links;
}

export function hasSocialLinks(links: SocialLinks | null | undefined): boolean {
  return SOCIAL_PLATFORMS.some((platform) => Boolean(links?.[platform]));
}
