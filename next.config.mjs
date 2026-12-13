/** @type {import('next').NextConfig} */
const nextConfig = {
  // reactCompiler: true  ← DIHAPUS: menyebabkan Turbopack panic
  // Turbopack (default di Next.js 15+) tidak kompatibel dengan babel-plugin-react-compiler
};

export default nextConfig;
