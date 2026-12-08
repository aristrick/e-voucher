/** @type {import("next").NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'autoplay=(self "https://www.youtube.com" "https://www.youtube-nocookie.com" "https://geo.dailymotion.com" "https://www.dailymotion.com")',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
