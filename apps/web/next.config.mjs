// @ts-check
/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@lankamerica/db", "@lankamerica/shared", "lightweight-charts"],
  experimental: {
    serverComponentsExternalPackages: ["@neondatabase/serverless", "yahoo-finance2"],
  },
}

export default nextConfig
