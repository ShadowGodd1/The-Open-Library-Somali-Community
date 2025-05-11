"use client";
import React, { createContext, useState, useContext, useEffect } from 'react';
import { translations } from './translations';

// Create context
const LocalizationContext = createContext();

// Available languages
export const LANGUAGES = {
  ENGLISH: 'en',
  SOMALI: 'so',
  ARABIC: 'ar',
};

// Language names for display
export const LANGUAGE_NAMES = {
  [LANGUAGES.ENGLISH]: 'English',
  [LANGUAGES.SOMALI]: 'Somali',
  [LANGUAGES.ARABIC]: 'العربية',
};

// Default language
const DEFAULT_LANGUAGE = LANGUAGES.ENGLISH;

// Provider component
export function LocalizationProvider({ children }) {
  // Get initial language from localStorage if available, otherwise use default
  const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
  const [isRTL, setIsRTL] = useState(false);
  
  // Initialize language on client-side
  useEffect(() => {
    const savedLanguage = localStorage.getItem('language');
    if (savedLanguage && Object.values(LANGUAGES).includes(savedLanguage)) {
      setLanguage(savedLanguage);
    }
  }, []);
  
  // Update RTL status when language changes
  useEffect(() => {
    // Arabic is RTL
    const rtl = language === LANGUAGES.ARABIC;
    setIsRTL(rtl);
    
    // Update HTML dir attribute
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    
    // Save language preference
    localStorage.setItem('language', language);
  }, [language]);
  
  // Change language
  const changeLanguage = (newLanguage) => {
    if (Object.values(LANGUAGES).includes(newLanguage)) {
      setLanguage(newLanguage);
    }
  };
  
  // Get translation for a key
  const t = (key) => {
    // Split the key by dots to access nested properties
    const keys = key.split('.');
    
    // Start with the translations for the current language
    let value = translations[language];
    
    // Traverse the nested properties
    for (const k of keys) {
      if (value && value[k] !== undefined) {
        value = value[k];
      } else {
        // If the key doesn't exist in the current language, try English
        if (language !== LANGUAGES.ENGLISH) {
          let englishValue = translations[LANGUAGES.ENGLISH];
          for (const k of keys) {
            if (englishValue && englishValue[k] !== undefined) {
              englishValue = englishValue[k];
            } else {
              return key; // Return the key itself if not found in English either
            }
          }
          return englishValue;
        }
        return key; // Return the key itself if not found
      }
    }
    
    return value;
  };
  
  // Context value
  const contextValue = {
    language,
    changeLanguage,
    t,
    isRTL,
    LANGUAGES,
    LANGUAGE_NAMES,
  };
  
  return (
    <LocalizationContext.Provider value={contextValue}>
      {children}
    </LocalizationContext.Provider>
  );
}

// Custom hook to use the localization context
export function useLocalization() {
  const context = useContext(LocalizationContext);
  if (!context) {
    throw new Error('useLocalization must be used within a LocalizationProvider');
  }
  return context;
}
