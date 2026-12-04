
const repoName =
  process.env.GITHUB_REPOSITORY?.split("/")[1] || "TRUSTNET";

const isProduction = process.env.NODE_ENV === "production";

const nextConfig = {
  output: "export",

  trailingSlash: true,

  images: {
    unoptimized: true
  },

  basePath: isProduction ? `/${repoName}` : ""
};

export default nextConfig;
