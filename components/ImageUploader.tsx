import React, { useCallback, useState } from 'react';
import type { ImageFile } from '../types';
import type { ThemeStyles } from '../themes';

interface ImageUploaderProps {
  images: ImageFile[];
  onImagesChange: (images: ImageFile[]) => void;
  maxImages?: number;
  themeStyles: ThemeStyles;
  t: (key: any, vars?: Record<string, string | number>) => string;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({
  images,
  onImagesChange,
  maxImages = 20,
  themeStyles,
  t,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingMessage, setLoadingMessage] = useState('');

  const processAndSetImages = useCallback(async (files: File[]) => {
    setIsLoading(true);
    setLoadingProgress(0);
    setLoadingMessage(t('uploaderButtonLoading'));


    const existingIds = new Set(images.map(img => img.id));
    
    // Filter for images and uniqueness within the dropped/selected files
    const uniqueIncomingFiles = new Map<string, File>();
    for (const file of files) {
        if (file.type.startsWith('image/')) {
            const id = `${file.name}-${file.lastModified}`;
            if (!uniqueIncomingFiles.has(id)) {
                uniqueIncomingFiles.set(id, file);
            }
        }
    }
    
    const filesToProcess = Array.from(uniqueIncomingFiles.values())
        .filter(file => !existingIds.has(`${file.name}-${file.lastModified}`));

    if (filesToProcess.length === 0) {
        setIsLoading(false);
        return;
    }

    const newImages: ImageFile[] = [];
    const totalFiles = filesToProcess.length;

    for (let i = 0; i < totalFiles; i++) {
        const file = filesToProcess[i];
        const newImage = {
            id: `${file.name}-${file.lastModified}`,
            file,
            preview: URL.createObjectURL(file),
        };
        newImages.push(newImage);

        const progress = Math.round(((i + 1) / totalFiles) * 100);
        setLoadingProgress(progress);

        // A small delay to allow UI to render progress.
        await new Promise(resolve => setTimeout(resolve, 20));
    }

    const combined = [...images, ...newImages];
    if (combined.length > maxImages) {
        alert(t('uploaderMaxImagesAlert', { maxImages }));
        const imagesToKeep = combined.slice(0, maxImages);
        const imagesToDiscard = combined.slice(maxImages);
        imagesToDiscard.forEach(img => URL.revokeObjectURL(img.preview));
        onImagesChange(imagesToKeep);
    } else {
        onImagesChange(combined);
    }
    
    // Using a timeout allows the progress bar to animate to 100% before disappearing
    setTimeout(() => {
        setIsLoading(false);
    }, 500);
  }, [images, onImagesChange, maxImages, t]);


  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      processAndSetImages(Array.from(event.target.files));
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation(); // Necessary to allow drop
    if (isLoading) return;
    if (!isDragging) setIsDragging(true);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isLoading) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processAndSetImages(Array.from(e.dataTransfer.files));
      e.dataTransfer.clearData();
    }
  };

  const handleRemoveImage = useCallback((idToRemove: string) => {
    const imageToRemove = images.find(image => image.id === idToRemove);
    if (imageToRemove) {
        URL.revokeObjectURL(imageToRemove.preview);
    }
    const filteredImages = images.filter((image) => image.id !== idToRemove);
    onImagesChange(filteredImages);
  }, [images, onImagesChange]);
  
  const handleRemoveAllImages = useCallback(() => {
    // Revoke object URLs to prevent memory leaks
    images.forEach(image => URL.revokeObjectURL(image.preview));
    // Clear the images array
    onImagesChange([]);
  }, [images, onImagesChange]);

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

  const handleBulkCrop = useCallback(async (aspectRatio: '16:9' | '9:16') => {
      const targetRatio = aspectRatio === '16:9' ? 16 / 9 : 9 / 16;
      
      setIsLoading(true);
      setLoadingProgress(0);
      setLoadingMessage(t('croppingImages'));
      
      try {
          const newImages: ImageFile[] = [];
          
          for (let i = 0; i < images.length; i++) {
              const image = images[i];
              const croppedFile = await cropImage(image.file, targetRatio);
              
              URL.revokeObjectURL(image.preview);
              
              newImages.push({
                  id: `${croppedFile.name}-${croppedFile.lastModified}-${Math.random()}`,
                  file: croppedFile,
                  preview: URL.createObjectURL(croppedFile),
              });

              setLoadingProgress(Math.round(((i + 1) / images.length) * 100));
          }
          
          onImagesChange(newImages);

      } catch (error) {
          console.error("Bulk crop failed:", error);
          alert('An error occurred while cropping images.');
      } finally {
          setTimeout(() => {
            setIsLoading(false);
          }, 500);
      }
  }, [images, onImagesChange, t]);


  const dropzoneBorderClasses = 'border-white/40';
  const topBorderClasses = themeStyles.headerBorder;
  const buttonClasses = themeStyles.button;

  return (
    <div 
      className={`flex flex-col h-full transition-all duration-300 ${isLoading ? 'cursor-not-allowed' : ''}`}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <h3 className="text-lg font-semibold text-white mb-4 flex-shrink-0">{t('uploaderTitle')}</h3>
      
      <div className="flex-grow min-h-0 flex flex-col">
        {images.length > 0 ? (
          <div className={`grid grid-cols-3 sm:grid-cols-4 gap-2 overflow-y-auto pr-2 flex-grow rounded-lg transition-all duration-300 ${isDragging ? 'ring-2 ring-red-500 ring-inset' : ''}`}>
            {images.map((image) => (
              <div key={image.id} className="relative group aspect-square">
                <img
                  src={image.preview}
                  alt="preview"
                  className="w-full h-full object-cover rounded-md"
                />
                <button
                  onClick={() => handleRemoveImage(image.id)}
                  className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100"
                  aria-label={t('removeImageAriaLabel', { fileName: image.file.name })}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        ) : (
          <label
            htmlFor="file-upload"
            className={`w-full h-full flex-grow flex items-center justify-center border-2 border-dashed rounded-lg text-center p-4 transition-colors duration-300 cursor-pointer ${isDragging ? 'border-red-500 bg-red-500/10' : dropzoneBorderClasses} hover:border-red-400`}
          >
            <div className="text-gray-300 pointer-events-none">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              <p className="mt-2 font-semibold">{t('dropzoneDrag')}</p>
            </div>
          </label>
        )}
      </div>

      <div className={`mt-auto pt-4 border-t flex-shrink-0 transition-colors duration-300 ${topBorderClasses}`}>
        {isLoading && (
          <div className="mb-4">
              <div className="w-full bg-gray-700/50 rounded-full h-2.5">
                  <div 
                      className="bg-green-500 h-2.5 rounded-full transition-all duration-150 ease-linear" 
                      style={{ width: `${loadingProgress}%` }}
                  ></div>
              </div>
          </div>
        )}
        
        {images.length > 0 && !isLoading && (
            <div className="flex items-center gap-2 mb-3">
                <button
                    onClick={() => handleBulkCrop('16:9')}
                    className={`w-full text-white px-3 py-2 rounded-md transition-colors text-sm bg-indigo-600 hover:bg-indigo-700`}
                >
                    {t('cropAll16_9')}
                </button>
                <button
                    onClick={() => handleBulkCrop('9:16')}
                    className={`w-full text-white px-3 py-2 rounded-md transition-colors text-sm bg-indigo-600 hover:bg-indigo-700`}
                >
                    {t('cropAll9_16')}
                </button>
            </div>
        )}

        <div className="flex items-center gap-2">
            <label
              htmlFor="file-upload"
              className={`flex-grow text-center cursor-pointer text-white px-4 py-2 rounded-md transition-colors block ${images.length >= maxImages || isLoading ? 'bg-gray-500 hover:bg-gray-500 cursor-not-allowed' : buttonClasses}`}
            >
              {isLoading ? `${loadingMessage}... (${loadingProgress}%)` : `${t('uploaderButtonSelect')} (${images.length}/${maxImages})`}
            </label>
             {images.length > 0 && !isLoading && (
              <button
                onClick={handleRemoveAllImages}
                className="p-2 rounded-md bg-red-600/80 hover:bg-red-700 text-white transition-colors flex-shrink-0"
                title={t('uploaderClearAll')}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
        </div>
        <input
          id="file-upload"
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
          disabled={images.length >= maxImages || isLoading}
        />
        <p className="text-xs text-gray-400 mt-2 text-center">
          {t('uploaderHelpText', { maxImages })}
        </p>
      </div>
    </div>
  );
};

export default ImageUploader;