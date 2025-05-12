/** @type {import('next').NextConfig} */
const nextConfig = {
  // Disable all static optimization
  output: 'export',
  // Disable image optimization
  images: {
    unoptimized: true,
  },
  // Ignore all errors
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Disable source maps
  productionBrowserSourceMaps: false,
  // Disable telemetry
  telemetry: {
    disabled: true,
  },
  // Skip all checks
  experimental: {
    skipTrailingSlashRedirect: true,
    skipMiddlewareUrlNormalize: true,
  },
  // Disable API routes during build
  rewrites: async () => {
    return {
      beforeFiles: [
        {
          source: '/api/:path*',
          destination: '/_error',
        },
      ],
    };
  },
};

module.exports = nextConfig;