import React, { useState, useEffect } from 'react';
import type { ThemeStyles } from '../themes';
import { getApiKeys, addApiKey, removeApiKey, getActiveKeyIndex, maskApiKey, type ApiKeyInfo } from '../services/apiKeyService';
import Spinner from './Spinner';

interface ApiKeyManagerModalProps {
    isOpen: boolean;
    onClose: () => void;
    themeStyles: ThemeStyles;
    t: (key: string, vars?: Record<string, string | number>) => string;
}

const ApiKeyManagerModal: React.FC<ApiKeyManagerModalProps> = ({ isOpen, onClose, themeStyles, t }) => {
    const [keys, setKeys] = useState<ApiKeyInfo[]>([]);
    const [activeIndex, setActiveIndex] = useState(0);
    const [newKey, setNewKey] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isAdding, setIsAdding] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setKeys(getApiKeys());
            setActiveIndex(getActiveKeyIndex());
            setNewKey('');
            setError(null);
        }
    }, [isOpen]);

    const handleAddKey = () => {
        if (!newKey.trim()) {
            setError(t('apiKeyManagerEmptyInput'));
            return;
        }

        setIsAdding(true);
        setError(null);

        // Small delay to show feedback
        setTimeout(() => {
            const success = addApiKey(newKey);
            if (success) {
                setKeys(getApiKeys());
                setActiveIndex(getActiveKeyIndex());
                setNewKey('');
            } else {
                setError(t('apiKeyManagerDuplicate'));
            }
            setIsAdding(false);
        }, 100);
    };

    const handleRemoveKey = (index: number) => {
        removeApiKey(index);
        setKeys(getApiKeys());
        setActiveIndex(getActiveKeyIndex());
    };

    const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleAddKey();
        }
    };

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown);
        }

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="api-key-modal-title"
        >
            <div
                className={`${themeStyles.panelBg} rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col ${themeStyles.text}`}
                onClick={(e) => e.stopPropagation()}
            >
                <header className={`flex items-center justify-between p-4 border-b ${themeStyles.headerBorder} flex-shrink-0`}>
                    <h2 id="api-key-modal-title" className="text-xl font-semibold text-white">
                        {t('apiKeyManagerTitle')}
                    </h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-white transition-colors"
                        aria-label="Close modal"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </header>

                <div className="p-6 overflow-y-auto space-y-4">
                    {/* Add new key input */}
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-300">
                            {t('apiKeyManagerAdd')}
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="password"
                                value={newKey}
                                onChange={(e) => setNewKey(e.target.value)}
                                onKeyPress={handleKeyPress}
                                placeholder={t('apiKeyManagerPlaceholder')}
                                className="flex-1 bg-black/30 text-sm text-gray-200 border border-white/20 rounded-md p-2 focus:ring-1 focus:ring-red-500 focus:outline-none"
                                disabled={isAdding}
                            />
                            <button
                                onClick={handleAddKey}
                                disabled={isAdding || !newKey.trim()}
                                className={`px-4 py-2 rounded-md text-white font-medium disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors ${themeStyles.button}`}
                            >
                                {isAdding ? <Spinner /> : t('apiKeyManagerAddButton')}
                            </button>
                        </div>
                        {error && (
                            <p className="text-sm text-red-400">{error}</p>
                        )}
                    </div>

                    {/* Keys list */}
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-gray-300">
                            {t('apiKeyManagerList')} ({keys.length})
                        </label>

                        {keys.length === 0 ? (
                            <div className="bg-black/20 rounded-md p-4 text-center text-gray-400">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mx-auto mb-2 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                                </svg>
                                <p>{t('apiKeyManagerEmpty')}</p>
                            </div>
                        ) : (
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                                {keys.map((keyInfo, index) => (
                                    <div
                                        key={index}
                                        className={`flex items-center justify-between bg-black/30 rounded-md p-3 border ${index === activeIndex ? 'border-green-500/50 bg-green-500/10' : 'border-white/10'
                                            }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <code className="text-sm text-gray-300 font-mono">
                                                {maskApiKey(keyInfo.key)}
                                            </code>
                                            {index === activeIndex && (
                                                <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">
                                                    {t('apiKeyManagerActive')}
                                                </span>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => handleRemoveKey(index)}
                                            className="text-red-400 hover:text-red-300 transition-colors p-1"
                                            aria-label={t('apiKeyManagerDelete')}
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Info text */}
                    <p className="text-xs text-gray-400">
                        {t('apiKeyManagerInfo')}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ApiKeyManagerModal;
