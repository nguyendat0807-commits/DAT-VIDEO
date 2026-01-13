import React from 'react';

interface LanguageSwitcherProps {
  language: 'vi' | 'en';
  onLanguageChange: (lang: 'vi' | 'en') => void;
}

const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ language, onLanguageChange }) => {
  return (
    <div className="fixed top-4 right-4 z-50 flex items-center bg-black/30 backdrop-blur-sm rounded-full p-1 border border-white/20">
      <button
        onClick={() => onLanguageChange('vi')}
        className={`px-3 py-1 text-sm rounded-full transition-colors ${language === 'vi' ? 'bg-white text-black' : 'text-white hover:bg-white/20'}`}
        aria-pressed={language === 'vi'}
      >
        VI
      </button>
      <button
        onClick={() => onLanguageChange('en')}
        className={`px-3 py-1 text-sm rounded-full transition-colors ${language === 'en' ? 'bg-white text-black' : 'text-white hover:bg-white/20'}`}
        aria-pressed={language === 'en'}
      >
        EN
      </button>
    </div>
  );
};

export default LanguageSwitcher;
