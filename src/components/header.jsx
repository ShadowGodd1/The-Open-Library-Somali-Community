"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocalization } from "../lib/localization/LocalizationContext";
import LanguageSelector from "./language-selector";

export default function Header() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const { t, isRTL } = useLocalization();

  // Simulate checking authentication status
  useEffect(() => {
    // In a real app, this would check for a valid session/token
    // For demo purposes, we'll just simulate a logged-in user
    const checkAuth = () => {
      // Simulate a 50% chance of being logged in
      const loggedIn = Math.random() > 0.5;
      setIsLoggedIn(loggedIn);

      // If logged in, simulate a 20% chance of being an admin
      if (loggedIn) {
        setIsAdmin(Math.random() > 0.8);
      }
    };

    checkAuth();
  }, []);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  // Close menu when route changes
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  return (
    <header className={`bg-white shadow-md ${isRTL ? "text-right" : "text-left"}`}>
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center py-4">
          <Link href="/" className="text-2xl font-bold text-blue-700">
            {t('appName')}
          </Link>

          {/* Language Selector */}
          <LanguageSelector />

          {/* Mobile menu button */}
          <button
            className="md:hidden text-gray-600 focus:outline-none"
            onClick={toggleMenu}
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              {isMenuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link
              href="/"
              className={`${
                pathname === "/" ? "text-blue-700 font-semibold" : "text-gray-600"
              } hover:text-blue-700`}
            >
              {t('home')}
            </Link>
            <Link
              href="/browse"
              className={`${
                pathname === "/browse" ? "text-blue-700 font-semibold" : "text-gray-600"
              } hover:text-blue-700`}
            >
              {t('browse')}
            </Link>
            <Link
              href="/search"
              className={`${
                pathname === "/search" ? "text-blue-700 font-semibold" : "text-gray-600"
              } hover:text-blue-700`}
            >
              {t('search')}
            </Link>
            <Link
              href="/contribute"
              className={`${
                pathname === "/contribute" ? "text-blue-700 font-semibold" : "text-gray-600"
              } hover:text-blue-700`}
            >
              {t('contribute')}
            </Link>

            {isLoggedIn ? (
              <>
                <Link
                  href="/dashboard"
                  className={`${
                    pathname === "/dashboard" ? "text-blue-700 font-semibold" : "text-gray-600"
                  } hover:text-blue-700`}
                >
                  {t('dashboard')}
                </Link>

                {isAdmin && (
                  <Link
                    href="/admin"
                    className={`${
                      pathname === "/admin" ? "text-blue-700 font-semibold" : "text-gray-600"
                    } hover:text-blue-700`}
                  >
                    {t('admin')}
                  </Link>
                )}

                <button
                  onClick={() => {
                    // In a real app, this would call a logout API
                    setIsLoggedIn(false);
                    setIsAdmin(false);
                  }}
                  className="bg-gray-100 px-4 py-2 rounded-lg text-gray-800 hover:bg-gray-200"
                >
                  {t('logout')}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="bg-gray-100 px-4 py-2 rounded-lg text-gray-800 hover:bg-gray-200"
                >
                  {t('login')}
                </Link>
                <Link
                  href="/signup"
                  className="bg-blue-700 px-4 py-2 rounded-lg text-white hover:bg-blue-800"
                >
                  {t('signup')}
                </Link>
              </>
            )}
          </nav>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <nav className="md:hidden py-4 border-t">
            <div className="flex flex-col space-y-4">
              <Link
                href="/"
                className={`${
                  pathname === "/" ? "text-blue-700 font-semibold" : "text-gray-600"
                } hover:text-blue-700 py-2`}
              >
                {t('home')}
              </Link>
              <Link
                href="/browse"
                className={`${
                  pathname === "/browse" ? "text-blue-700 font-semibold" : "text-gray-600"
                } hover:text-blue-700 py-2`}
              >
                {t('browse')}
              </Link>
              <Link
                href="/search"
                className={`${
                  pathname === "/search" ? "text-blue-700 font-semibold" : "text-gray-600"
                } hover:text-blue-700 py-2`}
              >
                {t('search')}
              </Link>
              <Link
                href="/contribute"
                className={`${
                  pathname === "/contribute" ? "text-blue-700 font-semibold" : "text-gray-600"
                } hover:text-blue-700 py-2`}
              >
                {t.contribute}
              </Link>

              {isLoggedIn ? (
                <>
                  <Link
                    href="/dashboard"
                    className={`${
                      pathname === "/dashboard" ? "text-blue-700 font-semibold" : "text-gray-600"
                    } hover:text-blue-700 py-2`}
                  >
                    {t.dashboard}
                  </Link>

                  {isAdmin && (
                    <Link
                      href="/admin"
                      className={`${
                        pathname === "/admin" ? "text-blue-700 font-semibold" : "text-gray-600"
                      } hover:text-blue-700 py-2`}
                    >
                      {t.admin}
                    </Link>
                  )}

                  <div className="pt-2">
                    <button
                      onClick={() => {
                        // In a real app, this would call a logout API
                        setIsLoggedIn(false);
                        setIsAdmin(false);
                        setIsMenuOpen(false);
                      }}
                      className="w-full bg-gray-100 px-4 py-2 rounded-lg text-gray-800 hover:bg-gray-200 text-center"
                    >
                      {t.logout}
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex flex-col space-y-2 pt-2">
                  <Link
                    href="/login"
                    className="bg-gray-100 px-4 py-2 rounded-lg text-gray-800 hover:bg-gray-200 text-center"
                  >
                    {t.login}
                  </Link>
                  <Link
                    href="/signup"
                    className="bg-blue-700 px-4 py-2 rounded-lg text-white hover:bg-blue-800 text-center"
                  >
                    {t.signup}
                  </Link>
                </div>
              )}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
