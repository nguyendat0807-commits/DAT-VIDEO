import React from 'react';
import type { ThemeStyles } from '../themes';

interface SplashScreenProps {
  onStart: () => void;
  themeStyles: ThemeStyles;
  t: (key: any) => string;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onStart, themeStyles, t }) => {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-8 text-white text-center">
      <div className="bg-black/30 backdrop-blur-md p-10 rounded-2xl shadow-2xl border border-white/20 max-w-2xl">
          <h1 className="text-5xl md:text-7xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white to-red-400 mb-4" style={{textShadow: '0 4px 12px rgba(220, 38, 38, 0.6)'}}>
            {t('splashTitle')}
          </h1>
          <p className="text-xl md:text-2xl text-gray-200 mb-8">
            {t('splashSubtitle')}
          </p>
          <button
            onClick={onStart}
            className={`text-white font-bold py-3 px-8 rounded-lg text-lg transition-transform transform hover:scale-105 ${themeStyles.button}`}
          >
            {t('splashButton')}
          </button>
      </div>
    </div>
  );
};

export default SplashScreen;
