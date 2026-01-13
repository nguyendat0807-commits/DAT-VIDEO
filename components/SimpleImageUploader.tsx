
import React from 'react';
import type { ImageFile } from '../types';

interface SimpleImageUploaderProps {
  image: ImageFile | null;
  onImageChange: (image: ImageFile | null) => void;
  label: string;
  t: (key: any, vars?: Record<string, string | number>) => string;
}

const cropImage = (file: File, targetAspectRatio: number): Promise<File> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);
        
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                URL.revokeObjectURL(objectUrl);
                return reject(new Error('Could not get canvas context'));
            }

            const { width: originalWidth, height: originalHeight } = img;
            const originalAspectRatio = originalWidth / originalHeight;

            let sx = 0, sy = 0, sWidth = originalWidth, sHeight = originalHeight;

            if (originalAspectRatio > targetAspectRatio) {
                sWidth = originalHeight * targetAspectRatio;
                sx = (originalWidth - sWidth) / 2;
            } else if (originalAspectRatio < targetAspectRatio) {
                sHeight = originalWidth / targetAspectRatio;
                sy = (originalHeight - sHeight) / 2;
            }

            canvas.width = sWidth;
            canvas.height = sHeight;

            ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, sWidth, sHeight);

            canvas.toBlob((blob) => {
                URL.revokeObjectURL(objectUrl);
                if (!blob) {
                    return reject(new Error('Canvas toBlob failed'));
                }
                const newFile = new File([blob], `cropped_${file.name}`, { type: file.type });
                resolve(newFile);
            }, file.type, 0.95);
        };
        
        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('Image failed to load'));
        };
        
        img.src = objectUrl;
    });
};

const SimpleImageUploader: React.FC<SimpleImageUploaderProps> = ({ image, onImageChange, label, t }) => {

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      if (file.type.startsWith('image/')) {
        if(image) URL.revokeObjectURL(image.preview);
        const newImage = {
          id: `${file.name}-${file.lastModified}`,
          file,
          preview: URL.createObjectURL(file),
        };
        onImageChange(newImage);
      }
    }
     event.target.value = '';
  };

  const handleRemove = (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (image) {
          URL.revokeObjectURL(image.preview);
          onImageChange(null);
      }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
       if (file.type.startsWith('image/')) {
        if(image) URL.revokeObjectURL(image.preview);
        const newImage = {
          id: `${file.name}-${file.lastModified}`,
          file,
          preview: URL.createObjectURL(file),
        };
        onImageChange(newImage);
      }
      e.dataTransfer.clearData();
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
      e.preventDefault();
      e.stopPropagation();
  };
  
  const handleCrop = async (aspectRatio: '16:9' | '9:16') => {
    if (!image) return;
    const targetRatio = aspectRatio === '16:9' ? 16 / 9 : 9 / 16;
    try {
        const croppedFile = await cropImage(image.file, targetRatio);
        URL.revokeObjectURL(image.preview); // clean up old preview
        const newImageFile = {
            id: `${croppedFile.name}-${croppedFile.lastModified}-${Math.random()}`,
            file: croppedFile,
            preview: URL.createObjectURL(croppedFile),
        };
        onImageChange(newImageFile);
    } catch (error) {
        console.error("Crop failed:", error);
        alert('An error occurred while cropping the image.');
    }
  };


  return (
    <div className="w-full h-full flex flex-col relative group">
      <label className="block text-xs font-medium text-gray-300 mb-1 flex-shrink-0 truncate">{label}</label>
      <label
        htmlFor={`uploader-${label.replace(/\s+/g, '-')}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        className="w-full flex-grow flex items-center justify-center border border-dashed border-gray-600 rounded-lg text-center cursor-pointer hover:border-red-500 transition-colors relative overflow-hidden bg-black/20"
      >
        {image ? (
            <>
                <img src={image.preview} alt="Preview" className="w-full h-full object-contain rounded-md" />
                <button
                    onClick={handleRemove}
                    className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 hover:bg-red-600 transition-colors z-20"
                    title={t('removeImageAriaLabel', { fileName: image.file.name })}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                </button>

                {/* Crop overlay */}
                <div className="absolute bottom-0 left-0 right-0 bg-black/70 p-1 flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <button
                        onClick={(e) => { e.preventDefault(); handleCrop('16:9'); }}
                        className="px-2 py-1 text-[10px] text-white bg-gray-700 hover:bg-gray-600 rounded border border-gray-500 transition-colors"
                    >
                        {t('cropButton16_9')}
                    </button>
                    <button
                        onClick={(e) => { e.preventDefault(); handleCrop('9:16'); }}
                        className="px-2 py-1 text-[10px] text-white bg-gray-700 hover:bg-gray-600 rounded border border-gray-500 transition-colors"
                    >
                        {t('cropButton9_16')}
                    </button>
                </div>
            </>
        ) : (
          <div className="text-gray-400 flex flex-col items-center justify-center p-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            <span className="text-xs">{t('uploaderButtonSelect')}</span>
          </div>
        )}
        <input
          id={`uploader-${label.replace(/\s+/g, '-')}`}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />
      </label>
    </div>
  );
};

export default SimpleImageUploader;
