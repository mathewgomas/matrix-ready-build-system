// apps/web/next.config.ts

const nextConfig = {
  /**
   * ✅ Fix workspace root warning in monorepo
   */
  outputFileTracingRoot: process.cwd(),

  /**
   * ✅ Future-safe place for config
   * (leave empty unless needed)
   */
};

export default nextConfig;

