import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  trailingSlash: true,
  images: {
    // All media comes from Sanity's CDN and is optimised by next/image. Never set `unoptimized`.
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.sanity.io', pathname: '/images/**' }],
    loader: 'custom',
    loaderFile: './src/sanity/lib/imageLoader.ts',
  },
  // The site stays out of search engines until launch. vercel.json sends the same header on Vercel;
  // this covers `next start` and any other host. Remove both together at launch.
  async headers() {
    return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
  },
}

export default nextConfig
