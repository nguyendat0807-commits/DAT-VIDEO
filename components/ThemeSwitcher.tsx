import React, { useState, useRef, useEffect } from 'react';
import { themes } from '../themes';

interface ThemeSwitcherProps {
    currentTheme: string;
    onThemeChange: (themeId: string) => void;
    t: (key: any) => string;
}

const themeOrder = ['dark', 'light', 'tet', 'bien'];

const PaletteIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
    </svg>
);


const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({ currentTheme, onThemeChange, t }) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const switcherRef = useRef<HTMLDivElement>(null);

    const handleThemeSelect = (themeId: string) => {
        onThemeChange(themeId);
        setIsMenuOpen(false); // Close menu after selecting a theme
    };

    // Effect to handle clicks outside the component to close the menu
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (switcherRef.current && !switcherRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };

        if (isMenuOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isMenuOpen]);

    return (
        <div 
            ref={switcherRef}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50"
        >
            {/* Theme options popup */}
            <div 
                className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-3 p-2 flex flex-row items-center gap-2 bg-black/50 backdrop-blur-lg rounded-lg border border-white/30 shadow-xl transition-all duration-200 ease-out origin-bottom
                ${isMenuOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}
            >
                {themeOrder.map(themeId => (
                    <button
                        key={themeId}
                        onClick={() => handleThemeSelect(themeId)}
                        className={`w-full text-center text-sm py-1.5 px-4 rounded-md transition-colors duration-200 whitespace-nowrap ${currentTheme === themeId ? 'bg-white/20 text-white font-semibold' : 'text-gray-200 hover:bg-white/10'}`}
                    >
                        {themes[themeId].name}
                    </button>
                ))}
            </div>

            {/* Main icon button */}
            <div
                onClick={() => setIsMenuOpen(!isMenuOpen)} // Toggle menu on click
                className="bg-black/40 backdrop-blur-md text-white p-3 rounded-full border border-white/30 hover:bg-white/20 transition-colors shadow-lg cursor-pointer"
                title={t('themeSwitcherTitle')}
            >
                <PaletteIcon />
            </div>
        </div>
    );
};

export default ThemeSwitcher;
