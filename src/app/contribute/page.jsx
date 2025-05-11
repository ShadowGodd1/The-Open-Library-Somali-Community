"use client";
import React, { useState } from "react";
import MainLayout from "../../components/main-layout";
import FileUpload from "../../components/file-upload";
import Link from "next/link";

export default function ContributePage() {
  const [activeTab, setActiveTab] = useState("upload");
  const [formData, setFormData] = useState({
    title: "",
    author: "",
    description: "",
    category: "",
    language: "",
    year: "",
    file: null,
    fileUrl: "",
    agreeTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;

    if (type === "file") {
      setFormData({
        ...formData,
        file: files[0],
      });
    } else {
      setFormData({
        ...formData,
        [name]: type === "checkbox" ? checked : value,
      });
    }

    // Clear error when field is edited
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: null,
      });
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    }

    if (!formData.author.trim()) {
      newErrors.author = "Author is required";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Description is required";
    }

    if (!formData.category) {
      newErrors.category = "Category is required";
    }

    if (!formData.language) {
      newErrors.language = "Language is required";
    }

    if (activeTab === "upload" && !formData.file) {
      newErrors.file = "File is required";
    }

    if (!formData.agreeTerms) {
      newErrors.agreeTerms = "You must agree to the terms and conditions";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      // Create contribution data
      const contributionData = {
        title: formData.title,
        author: formData.author,
        description: formData.description,
        category: formData.category,
        language: formData.language,
        year: formData.year || undefined,
        type: activeTab,
      };

      if (activeTab === "upload" && formData.fileUrl) {
        contributionData.file_url = formData.fileUrl;
      }

      // Submit contribution to API
      const response = await fetch('/api/contributions/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(contributionData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit contribution');
      }

      setSubmitSuccess(true);

      // Reset form
      setFormData({
        title: "",
        author: "",
        description: "",
        category: "",
        language: "",
        year: "",
        file: null,
        fileUrl: "",
        agreeTerms: false,
      });
    } catch (error) {
      console.error('Error submitting contribution:', error);
      setErrors({
        form: error.message || "Failed to submit contribution. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileUploaded = (fileData) => {
    setFormData({
      ...formData,
      file: {
        name: fileData.originalName,
        type: fileData.type,
        size: fileData.size,
      },
      fileUrl: fileData.url,
    });

    // Clear file error if it exists
    if (errors.file) {
      setErrors({
        ...errors,
        file: null,
      });
    }
  };

  return (
    <MainLayout>
      <div className="bg-blue-700 text-white py-12">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">Contribute to Our Library</h1>
          <p className="text-lg md:text-xl">
            Help preserve Somali literature and cultural heritage by contributing materials
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          {submitSuccess ? (
            <div className="bg-green-100 text-green-700 p-6 rounded-lg text-center">
              <svg
                className="w-16 h-16 mx-auto mb-4 text-green-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <h2 className="text-2xl font-bold mb-4">Contribution Submitted Successfully!</h2>
              <p className="mb-6">
                Thank you for your contribution to The Open Library of Somali Community. Our team will review your submission and publish it soon.
              </p>
              <div className="flex justify-center gap-4">
                <Link
                  href="/contribute"
                  className="bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-800"
                  onClick={() => setSubmitSuccess(false)}
                >
                  Submit Another
                </Link>
                <Link
                  href="/"
                  className="border-2 border-blue-700 text-blue-700 px-6 py-3 rounded-lg font-semibold hover:bg-blue-50"
                >
                  Return Home
                </Link>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-lg overflow-hidden">
              <div className="flex border-b">
                <button
                  className={`flex-1 py-4 text-center font-semibold ${
                    activeTab === "upload"
                      ? "bg-blue-700 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                  onClick={() => setActiveTab("upload")}
                >
                  Upload Material
                </button>
                <button
                  className={`flex-1 py-4 text-center font-semibold ${
                    activeTab === "suggest"
                      ? "bg-blue-700 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                  onClick={() => setActiveTab("suggest")}
                >
                  Suggest Material
                </button>
              </div>

              <div className="p-8">
                <h2 className="text-2xl font-bold mb-6">
                  {activeTab === "upload" ? "Upload a New Material" : "Suggest a Material"}
                </h2>

                {errors.form && (
                  <div className="bg-red-100 text-red-700 p-4 rounded-lg mb-6">
                    {errors.form}
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div>
                      <label htmlFor="title" className="block text-gray-700 font-medium mb-2">
                        Title
                      </label>
                      <input
                        type="text"
                        id="title"
                        name="title"
                        value={formData.title}
                        onChange={handleChange}
                        className={`w-full px-4 py-3 rounded-lg border ${
                          errors.title ? "border-red-500" : "border-gray-300"
                        } focus:outline-none focus:ring-2 focus:ring-blue-500`}
                      />
                      {errors.title && (
                        <p className="text-red-500 text-sm mt-1">{errors.title}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="author" className="block text-gray-700 font-medium mb-2">
                        Author
                      </label>
                      <input
                        type="text"
                        id="author"
                        name="author"
                        value={formData.author}
                        onChange={handleChange}
                        className={`w-full px-4 py-3 rounded-lg border ${
                          errors.author ? "border-red-500" : "border-gray-300"
                        } focus:outline-none focus:ring-2 focus:ring-blue-500`}
                      />
                      {errors.author && (
                        <p className="text-red-500 text-sm mt-1">{errors.author}</p>
                      )}
                    </div>
                  </div>

                  <div className="mb-6">
                    <label htmlFor="description" className="block text-gray-700 font-medium mb-2">
                      Description
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      rows="4"
                      value={formData.description}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 rounded-lg border ${
                        errors.description ? "border-red-500" : "border-gray-300"
                      } focus:outline-none focus:ring-2 focus:ring-blue-500`}
                    ></textarea>
                    {errors.description && (
                      <p className="text-red-500 text-sm mt-1">{errors.description}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                    <div>
                      <label htmlFor="category" className="block text-gray-700 font-medium mb-2">
                        Category
                      </label>
                      <select
                        id="category"
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        className={`w-full px-4 py-3 rounded-lg border ${
                          errors.category ? "border-red-500" : "border-gray-300"
                        } focus:outline-none focus:ring-2 focus:ring-blue-500`}
                      >
                        <option value="">Select Category</option>
                        <option value="books">Books</option>
                        <option value="manuscripts">Manuscripts</option>
                        <option value="audio">Audio</option>
                        <option value="research">Research</option>
                      </select>
                      {errors.category && (
                        <p className="text-red-500 text-sm mt-1">{errors.category}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="language" className="block text-gray-700 font-medium mb-2">
                        Language
                      </label>
                      <select
                        id="language"
                        name="language"
                        value={formData.language}
                        onChange={handleChange}
                        className={`w-full px-4 py-3 rounded-lg border ${
                          errors.language ? "border-red-500" : "border-gray-300"
                        } focus:outline-none focus:ring-2 focus:ring-blue-500`}
                      >
                        <option value="">Select Language</option>
                        <option value="somali">Somali</option>
                        <option value="english">English</option>
                        <option value="arabic">Arabic</option>
                        <option value="other">Other</option>
                      </select>
                      {errors.language && (
                        <p className="text-red-500 text-sm mt-1">{errors.language}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="year" className="block text-gray-700 font-medium mb-2">
                        Year (Optional)
                      </label>
                      <input
                        type="text"
                        id="year"
                        name="year"
                        value={formData.year}
                        onChange={handleChange}
                        placeholder="e.g. 2020"
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  {activeTab === "upload" && (
                    <div className="mb-8">
                      <label htmlFor="file" className="block text-gray-700 font-medium mb-2">
                        Upload File
                      </label>
                      <FileUpload
                        onFileUploaded={handleFileUploaded}
                        acceptedFileTypes="application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,audio/mpeg,video/mp4"
                        maxSizeMB={20}
                      />
                      {errors.file && (
                        <p className="text-red-500 text-sm mt-1">{errors.file}</p>
                      )}
                    </div>
                  )}

                  <div className="mb-8">
                    <div className="flex items-start">
                      <input
                        type="checkbox"
                        id="agreeTerms"
                        name="agreeTerms"
                        checked={formData.agreeTerms}
                        onChange={handleChange}
                        className="mt-1"
                      />
                      <label htmlFor="agreeTerms" className="ml-2 text-gray-700">
                        I confirm that I have the rights to share this material and agree to the{" "}
                        <Link href="/terms" className="text-blue-700 hover:underline">
                          Terms of Service
                        </Link>
                      </label>
                    </div>
                    {errors.agreeTerms && (
                      <p className="text-red-500 text-sm mt-1">{errors.agreeTerms}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold ${
                      isSubmitting ? "opacity-70 cursor-not-allowed" : "hover:bg-blue-800"
                    }`}
                  >
                    {isSubmitting ? (
                      <span className="flex items-center justify-center">
                        <svg
                          className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        Submitting...
                      </span>
                    ) : (
                      `Submit ${activeTab === "upload" ? "Material" : "Suggestion"}`
                    )}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
