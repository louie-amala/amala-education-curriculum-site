/** @type {import('next').NextConfig} */
const nextConfig = {
  // content-source YAML is read at build time via fs; nothing special needed yet.

  // Renamed programmes keep their old URLs working.
  async redirects() {
    return [
      { source: "/programmes/changemaker-courses", destination: "/programmes/changemaker-partners", permanent: true },
    ];
  },
};

export default nextConfig;
