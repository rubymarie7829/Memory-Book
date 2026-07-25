/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Supabase Storage renders public/signed media through Next/Image.
  // Add the project's storage host once NEXT_PUBLIC_SUPABASE_URL is known,
  // or configure it here at deploy time.
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/**",
      },
    ],
  },
  experimental: {
    // Server Actions are stable in Next 15; keep body size generous for
    // metadata payloads. Large media is uploaded directly to Storage, not
    // through Server Actions.
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
};

export default nextConfig;
