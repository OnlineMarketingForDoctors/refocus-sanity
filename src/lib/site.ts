export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://refocushub.co.uk').replace(/\/$/, '')
export const abs = (path: string) => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
