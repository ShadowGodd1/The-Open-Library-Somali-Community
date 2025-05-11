"use client";
import React, { useState } from "react";
import Header from "./header";
import Footer from "./footer";
import { OrganizationStructuredData } from "./structured-data";

export default function MainLayout({ children }) {
  const [currentLang, setCurrentLang] = useState("en");
  const isRTL = currentLang === "ar";

  return (
    <div className={`min-h-screen flex flex-col ${isRTL ? "text-right" : "text-left"}`}>
      <OrganizationStructuredData />
      <Header currentLang={currentLang} setCurrentLang={setCurrentLang} />
      <main className="flex-grow">{children}</main>
      <Footer currentLang={currentLang} />
    </div>
  );
}
