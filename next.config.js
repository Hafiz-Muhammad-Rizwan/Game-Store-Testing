/** @type {import('next').NextConfig} */
const githubPages = process.env.GITHUB_PAGES === 'true';
const basePath = githubPages ? process.env.NEXT_PUBLIC_BASE_PATH || '' : '';
const config = {
  ...(process.env.PLAYWRIGHT_TEST === 'true' ? { distDir: '.next-playwright' } : {}),
  ...(githubPages ? { output: 'export', basePath, assetPrefix: basePath ? `${basePath}/` : undefined, trailingSlash: true } : {}),
  experimental: { cpus: 1, workerThreads: false },
  allowedDevOrigins: ['127.0.0.1'],
};

if (!githubPages) {
  config.redirects = async () => [
    ['/index.html', '/'], ['/DBProjectHtmlFile.html', '/'],
    ['/Prductspage.html', '/products'], ['/About.html', '/about'],
    ['/LoginPageHtml.html', '/login'], ['/SignupPagehtml.html', '/signup'],
    ['/AddtoCart.html', '/cart'], ['/TakeEmailForgotPassword.html', '/forgot-password'],
    ['/OTPVerification.html', '/verify-otp'], ['/ResetPassword.html', '/reset-password'],
    ['/AdminHome.html', '/admin'], ['/AddProduct.html', '/admin/products/new'],
    ['/UpdateProduct.html', '/admin/products/edit'], ['/AdminUserInformation.html', '/admin/users'],
    ['/UpdateUser.html', '/admin/users/edit'], ['/AdminPurchaseHistory.html', '/admin/purchases'],
  ].map(([source, destination]) => ({ source, destination, permanent: true }));
  if (process.env.PLAYWRIGHT_TEST !== 'true') {
    config.rewrites = async () => [
      { source: '/api/:path*', destination: `${process.env.API_PROXY_TARGET || 'http://127.0.0.1:4000'}/:path*` },
    ];
  }
}

module.exports = config;
