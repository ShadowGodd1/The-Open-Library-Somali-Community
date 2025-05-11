"use client";
import React, { useState, useEffect } from "react";
import MainLayout from "../../components/main-layout";
import Link from "next/link";

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState("contributions");
  const [userData, setUserData] = useState(null);
  const [contributions, setContributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Simulate user authentication
  // In a real app, this would check for a valid session/token
  useEffect(() => {
    // Simulate fetching user data
    const mockUser = {
      id: "1",
      firstName: "John",
      lastName: "Doe",
      email: "user@example.com",
      role: "user",
      joinedDate: "2023-01-10T00:00:00Z"
    };
    
    setUserData(mockUser);
    
    // Fetch user contributions
    async function fetchContributions() {
      try {
        const response = await fetch("/api/user/contributions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: mockUser.id,
          }),
        });
        
        const data = await response.json();
        
        if (response.ok) {
          setContributions(data.data.contributions);
        } else {
          setError(data.error || "Failed to fetch contributions");
        }
      } catch (err) {
        setError("An error occurred while fetching your contributions");
      } finally {
        setLoading(false);
      }
    }
    
    fetchContributions();
  }, []);

  if (!userData) {
    return (
      <MainLayout>
        <div className="container mx-auto px-4 py-12">
          <div className="bg-yellow-100 text-yellow-800 p-6 rounded-lg">
            <h2 className="text-2xl font-bold mb-4">Authentication Required</h2>
            <p className="mb-4">You need to log in to access your dashboard.</p>
            <Link
              href="/login"
              className="bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-800"
            >
              Log In
            </Link>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="bg-blue-700 text-white py-12">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">Your Dashboard</h1>
          <p className="text-lg md:text-xl">
            Welcome back, {userData.firstName} {userData.lastName}
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Sidebar */}
          <div className="md:w-1/4">
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="p-6 bg-gray-50 border-b">
                <h2 className="text-xl font-semibold">Account</h2>
                <p className="text-gray-600 mt-1">{userData.email}</p>
              </div>
              <nav className="p-4">
                <ul className="space-y-1">
                  <li>
                    <button
                      onClick={() => setActiveTab("contributions")}
                      className={`w-full text-left px-4 py-2 rounded-lg ${
                        activeTab === "contributions"
                          ? "bg-blue-100 text-blue-700"
                          : "hover:bg-gray-100"
                      }`}
                    >
                      My Contributions
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => setActiveTab("favorites")}
                      className={`w-full text-left px-4 py-2 rounded-lg ${
                        activeTab === "favorites"
                          ? "bg-blue-100 text-blue-700"
                          : "hover:bg-gray-100"
                      }`}
                    >
                      Favorites
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => setActiveTab("downloads")}
                      className={`w-full text-left px-4 py-2 rounded-lg ${
                        activeTab === "downloads"
                          ? "bg-blue-100 text-blue-700"
                          : "hover:bg-gray-100"
                      }`}
                    >
                      Downloads
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => setActiveTab("settings")}
                      className={`w-full text-left px-4 py-2 rounded-lg ${
                        activeTab === "settings"
                          ? "bg-blue-100 text-blue-700"
                          : "hover:bg-gray-100"
                      }`}
                    >
                      Account Settings
                    </button>
                  </li>
                </ul>
              </nav>
              <div className="p-4 border-t">
                <Link
                  href="/contribute"
                  className="block w-full bg-blue-700 text-white text-center px-4 py-2 rounded-lg hover:bg-blue-800"
                >
                  Contribute New Material
                </Link>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="md:w-3/4">
            <div className="bg-white rounded-lg shadow-md p-6">
              {activeTab === "contributions" && (
                <div>
                  <h2 className="text-2xl font-bold mb-6">My Contributions</h2>
                  
                  {loading ? (
                    <div className="flex justify-center items-center h-64">
                      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-700"></div>
                    </div>
                  ) : error ? (
                    <div className="bg-red-100 text-red-700 p-4 rounded-lg">
                      {error}
                    </div>
                  ) : contributions.length === 0 ? (
                    <div className="bg-gray-100 p-8 rounded-lg text-center">
                      <h3 className="text-xl font-semibold mb-2">No contributions yet</h3>
                      <p className="text-gray-600 mb-4">
                        You haven't contributed any materials to the library yet.
                      </p>
                      <Link
                        href="/contribute"
                        className="bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-800"
                      >
                        Contribute Now
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {contributions.map((contribution) => (
                        <div
                          key={contribution.id}
                          className="border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                        >
                          <div className="flex flex-col md:flex-row">
                            {contribution.materialDetails?.thumbnail_url && (
                              <div className="md:w-1/4">
                                <img
                                  src={contribution.materialDetails.thumbnail_url}
                                  alt={contribution.title}
                                  className="w-full h-40 object-cover"
                                />
                              </div>
                            )}
                            <div className="p-4 md:w-3/4">
                              <div className="flex justify-between items-start">
                                <div>
                                  <h3 className="text-xl font-bold mb-2">{contribution.title}</h3>
                                  {contribution.materialDetails?.author && (
                                    <p className="text-gray-600 mb-2">
                                      by {contribution.materialDetails.author}
                                    </p>
                                  )}
                                </div>
                                <span
                                  className={`px-3 py-1 rounded-full text-sm ${
                                    contribution.status === "approved"
                                      ? "bg-green-100 text-green-800"
                                      : contribution.status === "pending"
                                      ? "bg-yellow-100 text-yellow-800"
                                      : "bg-red-100 text-red-800"
                                  }`}
                                >
                                  {contribution.status.charAt(0).toUpperCase() + contribution.status.slice(1)}
                                </span>
                              </div>
                              
                              {contribution.materialDetails?.categories && (
                                <div className="mt-2 flex flex-wrap gap-2 mb-4">
                                  {contribution.materialDetails.categories.map((category, index) => (
                                    <span
                                      key={index}
                                      className="px-2 py-1 bg-gray-200 rounded-full text-sm"
                                    >
                                      {category}
                                    </span>
                                  ))}
                                </div>
                              )}
                              
                              <div className="text-sm text-gray-500 mt-2">
                                Submitted: {new Date(contribution.submittedAt).toLocaleDateString()}
                              </div>
                              
                              {contribution.materialId && (
                                <div className="mt-4">
                                  <Link
                                    href={`/material/${contribution.materialId}`}
                                    className="text-blue-700 hover:underline"
                                  >
                                    View Material
                                  </Link>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "favorites" && (
                <div>
                  <h2 className="text-2xl font-bold mb-6">Favorites</h2>
                  <div className="bg-gray-100 p-8 rounded-lg text-center">
                    <h3 className="text-xl font-semibold mb-2">No favorites yet</h3>
                    <p className="text-gray-600 mb-4">
                      You haven't added any materials to your favorites yet.
                    </p>
                    <Link
                      href="/browse"
                      className="bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-800"
                    >
                      Browse Library
                    </Link>
                  </div>
                </div>
              )}

              {activeTab === "downloads" && (
                <div>
                  <h2 className="text-2xl font-bold mb-6">Downloads</h2>
                  <div className="bg-gray-100 p-8 rounded-lg text-center">
                    <h3 className="text-xl font-semibold mb-2">No downloads yet</h3>
                    <p className="text-gray-600 mb-4">
                      You haven't downloaded any materials yet.
                    </p>
                    <Link
                      href="/browse"
                      className="bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-800"
                    >
                      Browse Library
                    </Link>
                  </div>
                </div>
              )}

              {activeTab === "settings" && (
                <div>
                  <h2 className="text-2xl font-bold mb-6">Account Settings</h2>
                  <form className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="firstName" className="block text-gray-700 font-medium mb-2">
                          First Name
                        </label>
                        <input
                          type="text"
                          id="firstName"
                          name="firstName"
                          defaultValue={userData.firstName}
                          className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label htmlFor="lastName" className="block text-gray-700 font-medium mb-2">
                          Last Name
                        </label>
                        <input
                          type="text"
                          id="lastName"
                          name="lastName"
                          defaultValue={userData.lastName}
                          className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="email" className="block text-gray-700 font-medium mb-2">
                        Email Address
                      </label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        defaultValue={userData.email}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold mb-3">Change Password</h3>
                      <div className="space-y-4">
                        <div>
                          <label htmlFor="currentPassword" className="block text-gray-700 font-medium mb-2">
                            Current Password
                          </label>
                          <input
                            type="password"
                            id="currentPassword"
                            name="currentPassword"
                            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label htmlFor="newPassword" className="block text-gray-700 font-medium mb-2">
                            New Password
                          </label>
                          <input
                            type="password"
                            id="newPassword"
                            name="newPassword"
                            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label htmlFor="confirmPassword" className="block text-gray-700 font-medium mb-2">
                            Confirm New Password
                          </label>
                          <input
                            type="password"
                            id="confirmPassword"
                            name="confirmPassword"
                            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="pt-4">
                      <button
                        type="submit"
                        className="bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-800"
                      >
                        Save Changes
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
