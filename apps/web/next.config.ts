import type { NextConfig } from 'next';

const apiTarget = process.env.INTERNAL_API_URL || process.env.API_URL || 'http://localhost:4000';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ['127.0.0.1', 'localhost'],

  experimental: {
    turbopackMinify: false,
  },

  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${apiTarget}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
