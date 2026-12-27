let userConfig = undefined
try {
  userConfig = await import('./v0-user-next.config')
} catch (e) {
  // ignore error
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable static export for CMS pages (can be toggled)
  // output: 'export',
  // trailingSlash: true,
  
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    // Vercel's image optimizer has a monthly quota, and this site ran through
    // it: covers change with every song, and each one was cut to a dozen sizes.
    // Past the quota, any size that isn't cached yet comes back as a 402. So
    // nothing goes through it. Remote art is asked for at the right size from
    // wherever it lives, and local pictures are saved at the size they're shown
    // (scripts/size-images.mjs).
    unoptimized: true,
  },
  experimental: {
    webpackBuildWorker: true,
    parallelServerBuildTraces: true,
    parallelServerCompiles: true,
  },
  // /blogging moved to /writing. Kept permanently so old links and anything
  // already shared keep resolving.
  async redirects() {
    return [
      {
        source: '/blogging',
        destination: '/writing/',
        permanent: true,
      },
      {
        source: '/blogging/:path*',
        destination: '/writing/:path*',
        permanent: true,
      },
    ]
  },
  // /sharing/<file> serves files straight from the Vercel Blob store (alen-is-blob)
  // while keeping the URL on this domain. Proxied by Vercel's routing layer — no function runs.
  async rewrites() {
    return [
      {
        source: '/sharing/:path+',
        destination: 'https://r8h8rkqgn3wryrnj.public.blob.vercel-storage.com/:path+',
      },
    ]
  },
  trailingSlash: true,
  poweredByHeader: false,
  compress: true,
}

mergeConfig(nextConfig, userConfig)

function mergeConfig(nextConfig, userConfig) {
  if (!userConfig) {
    return
  }

  for (const key in userConfig) {
    if (
      typeof nextConfig[key] === 'object' &&
      !Array.isArray(nextConfig[key])
    ) {
      nextConfig[key] = {
        ...nextConfig[key],
        ...userConfig[key],
      }
    } else {
      nextConfig[key] = userConfig[key]
    }
  }
}

export default nextConfig
