import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the project root so lock files in parent folders are ignored.
  turbopack: { root: import.meta.dirname },
  // Stop `next dev` from writing an AGENTS.md into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
