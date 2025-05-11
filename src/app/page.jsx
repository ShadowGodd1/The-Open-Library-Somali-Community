"use client";
import React from "react";
import Link from "next/link";
import FeaturedMaterials from "../components/featured-materials";
import MainLayout from "../components/main-layout";

export default function HomePage() {
  return (
    <MainLayout>
      <HomeContent />
    </MainLayout>
  );
}

function HomeContent() {
  // This component will be rendered inside MainLayout which already handles language state
  // We'll access the language context from the parent component
  const translations = {
    en: {
      title: "The Open Library of Somali Community",
      subtitle:
        "Discover, preserve, and share Somali literature and cultural heritage",
      browseLibrary: "Browse Library",
      contribute: "Contribute",
      search: "Search for books, manuscripts, or audio...",
      featuredMaterials: "Featured Materials",
      browseByCategory: "Browse by Category",
      categories: {
        books: "Books",
        manuscripts: "Manuscripts",
        audio: "Audio",
        research: "Academic Research",
      },
      heritage: "Help Preserve Our Heritage",
      joinCommunity:
        "Join our community and contribute to preserving Somali literature and culture",
      createAccount: "Create an Account",
    },
    so: {
      title: "Maktabadda Furan ee Bulshada Soomaaliyeed",
      subtitle:
        "Hel, ilaali, oo la wadaag dhaxalka suugaanta iyo dhaqanka Soomaaliyeed",
      browseLibrary: "Baadh Maktabadda",
      contribute: "Ka Qeybgal",
      search: "Raadi buugaag, qoraalada gacanta, ama maqal...",
      featuredMaterials: "Qoraallo La Soo Xulay",
      browseByCategory: "Baadh Qaybaha",
      categories: {
        books: "Buugaag",
        manuscripts: "Qoraalada Gacanta",
        audio: "Maqal",
        research: "Cilmi-baadhis",
      },
      heritage: "Naga Caawi Ilaalinta Dhaxalkeena",
      joinCommunity:
        "Ku soo biir bulshadeena oo ka qeybqaado ilaalinta suugaanta iyo dhaqanka Soomaaliyeed",
      createAccount: "Sameyso Akoon",
    },
    ar: {
      title: "المكتبة المفتوحة للمجتمع الصومالي",
      subtitle: "اكتشف وحافظ وشارك التراث الأدبي والثقافي الصومالي",
      browseLibrary: "تصفح المكتبة",
      contribute: "ساهم",
      search: "ابحث عن الكتب والمخطوطات والصوتيات...",
      featuredMaterials: "المواد المميزة",
      browseByCategory: "تصفح حسب الفئة",
      categories: {
        books: "الكتب",
        manuscripts: "المخطوطات",
        audio: "الصوتيات",
        research: "البحث الأكاديمي",
      },
      heritage: "ساعد في الحفاظ على تراثنا",
      joinCommunity:
        "انضم إلى مجتمعنا وساهم في الحفاظ على الأدب والثقافة الصومالية",
      createAccount: "إنشاء حساب",
    },
  };

  // Default to English for now
  const t = translations.en;

  return (
    <>
      <div className="bg-blue-700 text-white py-16">
        <div className="container mx-auto px-4">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">{t.title}</h1>
          <p className="text-xl md:text-2xl mb-8">{t.subtitle}</p>
          <div className="flex gap-4">
            <Link
              href="/browse"
              className="bg-white text-blue-700 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100"
            >
              {t.browseLibrary}
            </Link>
            <Link
              href="/contribute"
              className="border-2 border-white text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-800"
            >
              {t.contribute}
            </Link>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 -mt-8">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <input
            type="search"
            placeholder={t.search}
            className="w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        <h2 className="text-3xl font-bold mb-8">{t.featuredMaterials}</h2>
        <FeaturedMaterials />
      </div>

      <div className="container mx-auto px-4 py-12">
        <h2 className="text-3xl font-bold mb-8">{t.browseByCategory}</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(t.categories).map(([key, value]) => (
            <Link
              key={key}
              href={`/category/${key}`}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow"
            >
              <h3 className="text-xl font-semibold">{value}</h3>
            </Link>
          ))}
        </div>
      </div>

      <div className="bg-gray-100 py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">{t.heritage}</h2>
          <p className="text-xl mb-8">{t.joinCommunity}</p>
          <Link
            href="/signup"
            className="bg-blue-700 text-white px-8 py-4 rounded-lg font-semibold hover:bg-blue-800"
          >
            {t.createAccount}
          </Link>
        </div>
      </div>
    </>
  );
}