"use client";
import React, { useState, useEffect } from "react";
import MainLayout from "../../components/main-layout";
import AnalyticsDashboard from "../../components/analytics-dashboard";
import Link from "next/link";

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [adminData, setAdminData] = useState(null);
  const [stats, setStats] = useState(null);
  const [pendingContributions, setPendingContributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Simulate admin authentication
  useEffect(() => {
    // Simulate fetching admin data
    const mockAdmin = {
      id: "2",
      firstName: "Admin",
      lastName: "User",
      email: "admin@example.com",
      role: "admin",
    };

    setAdminData(mockAdmin);

    // Fetch admin stats
    async function fetchAdminStats() {
      try {
        const response = await fetch("/api/admin/stats");
        const data = await response.json();

        if (response.ok) {
          setStats(data.data);
          setPendingContributions(data.data.pendingContributionsList || []);
        } else {
          setError(data.error || "Failed to fetch admin statistics");
        }
      } catch (err) {
        setError("An error occurred while fetching admin data");
      } finally {
        setLoading(false);
      }
    }

    fetchAdminStats();
  }, []);

  if (!adminData) {
    return (
      <MainLayout>
        <div className="container mx-auto px-4 py-12">
          <div className="bg-yellow-100 text-yellow-800 p-6 rounded-lg">
            <h2 className="text-2xl font-bold mb-4">Admin Access Required</h2>
            <p className="mb-4">You need admin privileges to access this page.</p>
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
      <div className="bg-gray-800 text-white py-12">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">Admin Dashboard</h1>
          <p className="text-lg md:text-xl">
            Manage content, users, and site settings
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Sidebar */}
          <div className="md:w-1/4">
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="p-6 bg-gray-50 border-b">
                <h2 className="text-xl font-semibold">Admin Panel</h2>
                <p className="text-gray-600 mt-1">{adminData.email}</p>
              </div>
              <nav className="p-4">
                <ul className="space-y-1">
                  <li>
                    <button
                      onClick={() => setActiveTab("overview")}
                      className={`w-full text-left px-4 py-2 rounded-lg ${
                        activeTab === "overview"
                          ? "bg-blue-100 text-blue-700"
                          : "hover:bg-gray-100"
                      }`}
                    >
                      Overview
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => setActiveTab("contributions")}
                      className={`w-full text-left px-4 py-2 rounded-lg ${
                        activeTab === "contributions"
                          ? "bg-blue-100 text-blue-700"
                          : "hover:bg-gray-100"
                      }`}
                    >
                      Pending Contributions
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => setActiveTab("materials")}
                      className={`w-full text-left px-4 py-2 rounded-lg ${
                        activeTab === "materials"
                          ? "bg-blue-100 text-blue-700"
                          : "hover:bg-gray-100"
                      }`}
                    >
                      Manage Materials
                    </button>
                  </li>
                  <li>
                    <button
                      onClick={() => setActiveTab("users")}
                      className={`w-full text-left px-4 py-2 rounded-lg ${
                        activeTab === "users"
                          ? "bg-blue-100 text-blue-700"
                          : "hover:bg-gray-100"
                      }`}
                    >
                      Manage Users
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
                      Site Settings
                    </button>
                  </li>
                </ul>
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="md:w-3/4">
            <div className="bg-white rounded-lg shadow-md p-6">
              {loading ? (
                <div className="flex justify-center items-center h-64">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-700"></div>
                </div>
              ) : error ? (
                <div className="bg-red-100 text-red-700 p-4 rounded-lg">
                  {error}
                </div>
              ) : (
                <>
                  {activeTab === "overview" && stats && (
                    <div>
                      <h2 className="text-2xl font-bold mb-6">Overview</h2>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                        <div className="bg-blue-50 p-6 rounded-lg border border-blue-100">
                          <h3 className="text-lg font-semibold text-blue-700 mb-2">Total Materials</h3>
                          <p className="text-3xl font-bold">{stats.totalMaterials}</p>
                        </div>
                        <div className="bg-green-50 p-6 rounded-lg border border-green-100">
                          <h3 className="text-lg font-semibold text-green-700 mb-2">Total Users</h3>
                          <p className="text-3xl font-bold">{stats.totalUsers}</p>
                        </div>
                        <div className="bg-purple-50 p-6 rounded-lg border border-purple-100">
                          <h3 className="text-lg font-semibold text-purple-700 mb-2">Total Downloads</h3>
                          <p className="text-3xl font-bold">{stats.totalDownloads.toLocaleString()}</p>
                        </div>
                        <div className="bg-yellow-50 p-6 rounded-lg border border-yellow-100">
                          <h3 className="text-lg font-semibold text-yellow-700 mb-2">Pending Contributions</h3>
                          <p className="text-3xl font-bold">{stats.pendingContributions}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                        <div>
                          <h3 className="text-xl font-semibold mb-4">Category Distribution</h3>
                          <div className="bg-gray-50 p-4 rounded-lg">
                            {Object.entries(stats.categoryCounts).map(([category, count]) => (
                              <div key={category} className="mb-3">
                                <div className="flex justify-between mb-1">
                                  <span>{category}</span>
                                  <span className="font-semibold">{count}</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2.5">
                                  <div
                                    className="bg-blue-600 h-2.5 rounded-full"
                                    style={{ width: `${(count / stats.totalMaterials) * 100}%` }}
                                  ></div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <h3 className="text-xl font-semibold mb-4">Popular Materials</h3>
                          <div className="bg-gray-50 p-4 rounded-lg">
                            <ul className="divide-y">
                              {stats.popularMaterials.map((material) => (
                                <li key={material.id} className="py-3">
                                  <div className="flex justify-between">
                                    <Link href={`/material/${material.id}`} className="text-blue-700 hover:underline">
                                      {material.title}
                                    </Link>
                                    <span className="text-gray-600">{material.views.toLocaleString()} views</span>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>

                      <div className="mt-12 border-t pt-8">
                        <h3 className="text-xl font-semibold mb-6">Detailed Analytics</h3>
                        <AnalyticsDashboard />
                      </div>
                    </div>
                  )}

                  {activeTab === "contributions" && (
                    <div>
                      <h2 className="text-2xl font-bold mb-6">Pending Contributions</h2>

                      {pendingContributions.length === 0 ? (
                        <div className="bg-gray-100 p-8 rounded-lg text-center">
                          <h3 className="text-xl font-semibold mb-2">No pending contributions</h3>
                          <p className="text-gray-600">
                            All contributions have been reviewed.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {pendingContributions.map((contribution) => (
                            <div
                              key={contribution.id}
                              className="border rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                            >
                              <div className="p-4">
                                <div className="flex justify-between items-start">
                                  <div>
                                    <h3 className="text-xl font-bold mb-2">{contribution.title}</h3>
                                    <p className="text-gray-600 mb-2">
                                      Submitted by: User ID {contribution.userId}
                                    </p>
                                  </div>
                                  <span className="px-3 py-1 rounded-full text-sm bg-yellow-100 text-yellow-800">
                                    Pending
                                  </span>
                                </div>

                                <div className="text-sm text-gray-500 mt-2">
                                  Submitted: {new Date(contribution.submittedAt).toLocaleDateString()}
                                </div>

                                {contribution.description && (
                                  <div className="mt-4 bg-gray-50 p-3 rounded">
                                    <p className="text-gray-700">{contribution.description}</p>
                                  </div>
                                )}

                                <div className="mt-6 flex gap-3">
                                  <button className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
                                    Approve
                                  </button>
                                  <button className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700">
                                    Reject
                                  </button>
                                  <button className="border border-gray-300 px-4 py-2 rounded hover:bg-gray-100">
                                    View Details
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === "materials" && (
                    <div>
                      <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-bold">Manage Materials</h2>
                        <button className="bg-blue-700 text-white px-4 py-2 rounded hover:bg-blue-800">
                          Add New Material
                        </button>
                      </div>

                      <div className="mb-6">
                        <div className="relative">
                          <input
                            type="search"
                            placeholder="Search materials..."
                            className="w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 pl-10"
                          />
                          <div className="absolute left-3 top-3 text-gray-400">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                            </svg>
                          </div>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="min-w-full bg-white">
                          <thead className="bg-gray-100">
                            <tr>
                              <th className="py-3 px-4 text-left">Title</th>
                              <th className="py-3 px-4 text-left">Author</th>
                              <th className="py-3 px-4 text-left">Category</th>
                              <th className="py-3 px-4 text-left">Date Added</th>
                              <th className="py-3 px-4 text-left">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {/* Sample table rows - in a real app, this would be populated from the API */}
                            <tr>
                              <td className="py-3 px-4">Aqoonta Iyo Afka</td>
                              <td className="py-3 px-4">Mohamed Farah Aidid</td>
                              <td className="py-3 px-4">Books</td>
                              <td className="py-3 px-4">Jan 15, 2023</td>
                              <td className="py-3 px-4">
                                <div className="flex space-x-2">
                                  <button className="text-blue-600 hover:text-blue-800">Edit</button>
                                  <button className="text-red-600 hover:text-red-800">Delete</button>
                                </div>
                              </td>
                            </tr>
                            <tr>
                              <td className="py-3 px-4">Sheekooyin Soomaaliyeed</td>
                              <td className="py-3 px-4">Axmed F. Cali</td>
                              <td className="py-3 px-4">Literature</td>
                              <td className="py-3 px-4">Feb 20, 2023</td>
                              <td className="py-3 px-4">
                                <div className="flex space-x-2">
                                  <button className="text-blue-600 hover:text-blue-800">Edit</button>
                                  <button className="text-red-600 hover:text-red-800">Delete</button>
                                </div>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      <div className="mt-6 flex justify-between items-center">
                        <div className="text-gray-600">
                          Showing 1-2 of {stats.totalMaterials} materials
                        </div>
                        <div className="flex space-x-2">
                          <button className="px-3 py-1 border rounded disabled:opacity-50">Previous</button>
                          <button className="px-3 py-1 border rounded">Next</button>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === "users" && (
                    <div>
                      <h2 className="text-2xl font-bold mb-6">Manage Users</h2>
                      <p className="text-gray-600 mb-4">
                        This section allows you to manage user accounts, permissions, and activity.
                      </p>
                      <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200 mb-6">
                        <p className="text-yellow-800">
                          This feature is under development and will be available soon.
                        </p>
                      </div>
                    </div>
                  )}

                  {activeTab === "settings" && (
                    <div>
                      <h2 className="text-2xl font-bold mb-6">Site Settings</h2>
                      <p className="text-gray-600 mb-4">
                        Configure global settings for the Open Library of Somali Community.
                      </p>
                      <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200 mb-6">
                        <p className="text-yellow-800">
                          This feature is under development and will be available soon.
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
