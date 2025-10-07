/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath: '/support', // Replace with actual folder name
  assetPrefix: '/support/',
  images: {
    unoptimized: true,
    loader: 'custom',
    loaderFile: './image-loader.js'
  }
}

module.exports = nextConfig