/** @type {import('next').NextConfig} */
const nextConfig = {
  // Skip all static optimization
  output: 'standalone',
  // Disable static optimization for all routes
  experimental: {
    esmExternals: 'loose',
  },
  // Ignore all errors
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Disable static optimization for problematic routes
  staticPageGenerationTimeout: 120,
  // Disable image optimization
  images: {
    unoptimized: true,
  },
  // Disable source maps
  productionBrowserSourceMaps: false,
  // Disable compression
  compress: false,
  // Disable telemetry
  telemetry: {
    disabled: true,
  },
};

export default nextConfig;
