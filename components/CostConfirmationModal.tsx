import React from 'react';
import type { ThemeStyles } from '../themes';

interface CostConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  themeStyles: ThemeStyles;
  t: (key: any, vars?: Record<string, string | number>) => string;
}

const CostConfirmationModal: React.FC<CostConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  themeStyles,
  t,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cost-confirmation-title"
    >
      <div
        className={`${themeStyles.panelBg} rounded-lg shadow-xl w-full max-w-md max-h-[90vh] flex flex-col ${themeStyles.text}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <h2 id="cost-confirmation-title" className="text-xl font-semibold text-white mb-4">{title}</h2>
          <p className="text-gray-300 mb-6 whitespace-pre-wrap">{message}</p>
          <div className="flex justify-end space-x-4">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-gray-600 hover:bg-gray-700 text-white transition-colors"
            >
              {t('costCancelButton')}
            </button>
            <button
              onClick={onConfirm}
              className={`px-4 py-2 w-40 rounded-md flex items-center justify-center text-white transition-colors ${themeStyles.button}`}
            >
              {t('costConfirmButton')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CostConfirmationModal;