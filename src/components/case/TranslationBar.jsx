import { useState } from 'react';

const LANGUAGES = [
  { code: 'en', name: 'English (Original)' },
  { code: 'hi', name: 'हिन्दी (Hindi)' },
  { code: 'kn', name: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ta', name: 'தமிழ் (Tamil)' },
  { code: 'te', name: 'తెలుగు (Telugu)' },
  { code: 'ml', name: 'മലയാളം (Malayalam)' },
  { code: 'bn', name: 'বাংলা (Bengali)' },
  { code: 'mr', name: 'मराठी (Marathi)' },
  { code: 'gu', name: 'ગુજરાતી (Gujarati)' },
  { code: 'pa', name: 'ਪੰਜਾਬੀ (Punjabi)' },
  { code: 'or', name: 'ଓଡ଼ିଆ (Odia)' },
  { code: 'as', name: 'অসমীয়া (Assamese)' },
  { code: 'ur', name: 'اردو (Urdu)' }
];

export default function TranslationBar({ currentLang, onLanguageChange, loading }) {
  return (
    <div className="bg-white border border-border rounded-lg p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm mb-6">
      <div className="flex items-center gap-3">
        <span className="text-2xl">🗣️</span>
        <div>
          <h4 className="text-sm font-bold text-secondary">Multilingual Legal Translation (Bhashini)</h4>
          <p className="text-xs text-text-secondary">Translate all plaint filings, evidence summaries, disputes, and frameworks in real-time</p>
        </div>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        {loading && (
          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <span className="inline-block w-4.5 h-4.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span>Translating page...</span>
          </div>
        )}
        <select
          value={currentLang}
          onChange={(e) => onLanguageChange(e.target.value)}
          disabled={loading}
          className="border border-border bg-[#FAFAF8] text-sm text-text-primary px-3 py-2 rounded-md font-medium focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-sm min-w-[200px] cursor-pointer hover:border-text-secondary transition-all"
        >
          {LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
