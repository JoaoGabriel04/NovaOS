import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Static export in production so Electron can serve the shell from disk.
  output: process.env.ELECTRON_BUILD ? 'export' : undefined,
  transpilePackages: [
    '@novaos/ui',
    '@novaos/utils',
    '@novaos/hooks',
    '@novaos/animations',
    '@novaos/shared',
    '@novaos/types',
  ],
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
};

export default nextConfig;
