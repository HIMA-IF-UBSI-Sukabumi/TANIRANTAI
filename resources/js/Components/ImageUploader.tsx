import { AlertCircle, ImageIcon, Upload, X } from 'lucide-react';
import { ChangeEvent, DragEvent, useEffect, useId, useRef, useState } from 'react';

export interface ImageUploaderProps {
    label?: string;
    helperText?: string;
    value?: File | null;
    initialPreviewUrl?: string | null;
    onChange: (file: File | null) => void;
    accept?: string;
    allowedMimeTypes?: string[];
    maxSizeMb?: number;
    error?: string;
    disabled?: boolean;
    required?: boolean;
    className?: string;
}

const DEFAULT_ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function formatFileSize(bytes: number): string {
    if (bytes < 1024 * 1024) {
        return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ImageUploader({
    label = 'Unggah Foto Bukti',
    helperText,
    value,
    initialPreviewUrl = null,
    onChange,
    accept = 'image/jpeg,image/png,image/webp',
    allowedMimeTypes = DEFAULT_ALLOWED_TYPES,
    maxSizeMb = 5,
    error,
    disabled = false,
    required = false,
    className = '',
}: ImageUploaderProps) {
    const inputId = useId();
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(value ?? null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(initialPreviewUrl);
    const [localError, setLocalError] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    useEffect(() => {
        if (value !== undefined) {
            setSelectedFile(value);
        }
    }, [value]);

    useEffect(() => {
        if (!selectedFile) {
            setPreviewUrl(initialPreviewUrl);
            return;
        }

        const objectUrl = URL.createObjectURL(selectedFile);
        setPreviewUrl(objectUrl);

        return () => {
            URL.revokeObjectURL(objectUrl);
        };
    }, [selectedFile, initialPreviewUrl]);

    const validateAndSetFile = (file: File | null) => {
        if (!file) {
            return;
        }

        if (!allowedMimeTypes.includes(file.type)) {
            setLocalError(
                'Format file tidak didukung. Gunakan gambar JPG, PNG, atau WEBP.'
            );
            return;
        }

        const maxBytes = maxSizeMb * 1024 * 1024;
        if (file.size > maxBytes) {
            setLocalError(`Ukuran gambar maksimal ${maxSizeMb} MB.`);
            return;
        }

        setLocalError(null);
        setSelectedFile(file);
        onChange(file);
    };

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        validateAndSetFile(file);
        e.target.value = '';
    };

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        if (disabled) {
            return;
        }
        const file = e.dataTransfer.files?.[0] ?? null;
        validateAndSetFile(file);
    };

    const handleClear = () => {
        setLocalError(null);
        setSelectedFile(null);
        setPreviewUrl(null);
        onChange(null);
        if (inputRef.current) {
            inputRef.current.value = '';
        }
    };

    const displayedError = localError || error;

    return (
        <div className={`space-y-2 ${className}`}>
            {label && (
                <label
                    htmlFor={inputId}
                    className="block text-sm font-medium text-gray-700"
                >
                    {label}
                    {required && <span className="text-red-600 ml-0.5">*</span>}
                </label>
            )}

            <input
                ref={inputRef}
                id={inputId}
                type="file"
                accept={accept}
                disabled={disabled}
                onChange={handleFileChange}
                className="sr-only"
            />

            {previewUrl ? (
                <div className="bg-white border border-[#E5E7EB] rounded-lg p-3">
                    <div className="relative overflow-hidden rounded-md border border-[#E5E7EB] bg-[#F9FAFB]">
                        <img
                            src={previewUrl}
                            alt="Preview gambar"
                            className="w-full max-h-64 object-contain mx-auto"
                        />
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0 text-xs text-gray-600">
                            <ImageIcon className="w-4 h-4 text-[#15803D] shrink-0" />
                            <span className="truncate font-medium text-gray-900">
                                {selectedFile ? selectedFile.name : 'Gambar terpasang'}
                            </span>
                            {selectedFile && (
                                <span className="text-gray-400 shrink-0 tabular-nums">
                                    ({formatFileSize(selectedFile.size)})
                                </span>
                            )}
                        </div>

                        {!disabled && (
                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => inputRef.current?.click()}
                                    className="rounded border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-[#F9FAFB] cursor-pointer"
                                >
                                    Ganti
                                </button>
                                <button
                                    type="button"
                                    onClick={handleClear}
                                    className="inline-flex items-center gap-1 rounded border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-medium text-[#B91C1C] hover:bg-red-100 cursor-pointer"
                                >
                                    <X className="w-3.5 h-3.5" />
                                    Hapus
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div
                    role="button"
                    tabIndex={disabled ? -1 : 0}
                    onClick={() => !disabled && inputRef.current?.click()}
                    onKeyDown={(e) => {
                        if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            inputRef.current?.click();
                        }
                    }}
                    onDragOver={(e) => {
                        e.preventDefault();
                        if (!disabled) {
                            setIsDragging(true);
                        }
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`border border-dashed rounded-lg p-6 text-center transition-colors flex flex-col items-center justify-center ${
                        disabled
                            ? 'bg-gray-100 border-[#E5E7EB] cursor-not-allowed opacity-60'
                            : isDragging
                              ? 'bg-[#F0FDF4] border-[#15803D] cursor-pointer'
                              : 'bg-[#F9FAFB] border-[#D1D5DB] hover:border-[#15803D] hover:bg-white cursor-pointer'
                    }`}
                >
                    <div className="h-10 w-10 rounded-full bg-white border border-[#E5E7EB] flex items-center justify-center text-[#15803D]">
                        <Upload className="w-5 h-5" />
                    </div>
                    <p className="mt-3 text-sm font-medium text-gray-900">
                        Klik untuk pilih gambar atau seret ke area ini
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                        {helperText ||
                            `Format JPG, PNG, atau WEBP (maksimal ${maxSizeMb} MB)`}
                    </p>
                </div>
            )}

            {displayedError && (
                <div className="flex items-center gap-1.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B91C1C]">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{displayedError}</span>
                </div>
            )}
        </div>
    );
}
