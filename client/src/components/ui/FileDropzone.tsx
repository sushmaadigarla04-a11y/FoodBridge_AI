import React, { useRef, useState } from 'react';
import { clsx } from 'clsx';
import { Upload, X, Camera } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface FileDropzoneProps {
  maxFiles?: number;
  maxSizeBytes?: number; // default 5MB
  accept?: string;
  files: File[];
  onChange: (files: File[]) => void;
  className?: string;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  maxFiles = 3,
  maxSizeBytes = 5 * 1024 * 1024,
  accept = 'image/jpeg,image/png,image/webp',
  files,
  onChange,
  className,
}) => {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const validateAndAdd = (newFiles: FileList | File[]) => {
    setErrorMsg(null);
    const addedFiles: File[] = [];

    for (let i = 0; i < newFiles.length; i++) {
      const file = newFiles[i];
      if (files.length + addedFiles.length >= maxFiles) {
        setErrorMsg(t('errors.maxFiles', { max: maxFiles }));
        break;
      }
      if (file.size > maxSizeBytes) {
        setErrorMsg(t('errors.fileTooLarge', { max: maxSizeBytes / (1024 * 1024) }));
        continue;
      }
      if (!file.type.match(/^image\/(jpeg|png|webp)$/)) {
        setErrorMsg(t('errors.invalidFileType'));
        continue;
      }
      addedFiles.push(file);
    }

    if (addedFiles.length > 0) {
      onChange([...files, ...addedFiles]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files) {
      validateAndAdd(e.dataTransfer.files);
    }
  };

  const removeFile = (index: number) => {
    const updated = files.filter((_, i) => i !== index);
    onChange(updated);
  };

  return (
    <div className={clsx('w-full', className)}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={clsx(
          'border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center text-center transition-colors duration-150',
          dragOver ? 'border-primary bg-primary-50/50' : 'border-charcoal-200 bg-surface-raised'
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple
          className="hidden"
          onChange={(e) => e.target.files && validateAndAdd(e.target.files)}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept={accept}
          capture="environment"
          className="hidden"
          onChange={(e) => e.target.files && validateAndAdd(e.target.files)}
        />

        <Upload className="w-8 h-8 text-charcoal-400 mb-2 stroke-1" />
        <p className="text-sm font-medium text-charcoal">
          {t('listing.photosHint')}
        </p>

        <div className="flex gap-2 mt-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 text-xs font-medium rounded border border-charcoal-200 bg-surface text-charcoal hover:bg-charcoal-100"
          >
            {t('listing.addPhoto')}
          </button>
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="px-3 py-1.5 text-xs font-medium rounded border border-charcoal-200 bg-surface text-charcoal hover:bg-charcoal-100 flex items-center gap-1.5 sm:hidden"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Camera</span>
          </button>
        </div>
      </div>

      {errorMsg && <p className="mt-2 text-xs text-error">{errorMsg}</p>}

      {files.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mt-3">
          {files.map((file, idx) => (
            <div
              key={idx}
              className="relative aspect-square rounded border border-charcoal-200 overflow-hidden bg-charcoal-50"
            >
              <img
                src={URL.createObjectURL(file)}
                alt={`Upload preview ${idx + 1}`}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => removeFile(idx)}
                className="absolute top-1 right-1 p-1 bg-charcoal-900/60 hover:bg-charcoal-900 text-white rounded transition-colors"
                aria-label={t('listing.removePhoto')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
