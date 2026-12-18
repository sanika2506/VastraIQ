export default {
  async headers() {
    return [{ source: "/", headers: [{ key: "X-Silai-Home", value: "1" }] }];
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination:
          (process.env.API_URL || "http://127.0.0.1:8000") + "/api/v1/:path*",
      },
    ];
  },
};
