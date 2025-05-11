import { NextResponse } from 'next/server';
import { verifyToken } from './lib/auth';

// Paths that require authentication
const authRequiredPaths = [
  '/dashboard',
  '/contribute',
];

// Paths that require admin role
const adminRequiredPaths = [
  '/admin',
];

// Public paths (no authentication required)
const publicPaths = [
  '/',
  '/login',
  '/signup',
  '/browse',
  '/search',
  '/category',
  '/material',
  '/api/auth/login',
  '/api/auth/signup',
  '/api/auth/logout',
  '/api/list-materials',
  '/api/materials/search',
  '/api/materials/detail',
];

// Special handling for createxyz integration
function handleCreateXyzIntegration(request) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-createxyz-project-id", "6531634e-6dd9-432e-bab5-54e92c9775b5");

  request.nextUrl.href = `https://www.create.xyz/${request.nextUrl.pathname}`;

  return NextResponse.rewrite(request.nextUrl, {
    request: {
      headers: requestHeaders,
    },
  });
}

export function middleware(request) {
  const { pathname } = request.nextUrl;

  // Handle createxyz integration
  if (pathname.startsWith('/integrations/')) {
    return handleCreateXyzIntegration(request);
  }

  // Check if the path is public
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // Get token from cookies
  const token = request.cookies.get('somali_library_token')?.value;

  // If no token and auth is required, redirect to login
  if (!token && isAuthRequiredPath(pathname)) {
    return redirectToLogin(request);
  }

  // Verify token
  const decodedToken = token ? verifyToken(token) : null;

  // If token is invalid and auth is required, redirect to login
  if (!decodedToken && isAuthRequiredPath(pathname)) {
    return redirectToLogin(request);
  }

  // If admin role is required but user is not admin, redirect to home
  if (isAdminRequiredPath(pathname) && (!decodedToken || decodedToken.role !== 'admin')) {
    return redirectToHome(request);
  }

  // Continue with the request
  return NextResponse.next();
}

// Check if the path is public
function isPublicPath(pathname) {
  return publicPaths.some(path => pathname === path || pathname.startsWith(`${path}/`));
}

// Check if the path requires authentication
function isAuthRequiredPath(pathname) {
  return authRequiredPaths.some(path => pathname === path || pathname.startsWith(`${path}/`));
}

// Check if the path requires admin role
function isAdminRequiredPath(pathname) {
  return adminRequiredPaths.some(path => pathname === path || pathname.startsWith(`${path}/`));
}

// Redirect to login page
function redirectToLogin(request) {
  const url = request.nextUrl.clone();
  url.pathname = '/login';
  url.search = `redirect=${request.nextUrl.pathname}`;
  return NextResponse.redirect(url);
}

// Redirect to home page
function redirectToHome(request) {
  const url = request.nextUrl.clone();
  url.pathname = '/';
  return NextResponse.redirect(url);
}

// Configure the middleware to run on specific paths
export const config = {
  matcher: [
    '/dashboard/:path*',
    '/admin/:path*',
    '/contribute/:path*',
    '/api/:path*',
    '/integrations/:path*',
  ],
  runtime: 'nodejs',
};