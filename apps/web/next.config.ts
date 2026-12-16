import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@dewem/database',
    '@dewem/ui',
    '@dewem/utils',
    '@dewem/validators',
  ],
};

export default nextConfig;
