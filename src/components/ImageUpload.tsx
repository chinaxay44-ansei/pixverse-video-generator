'use client';

import { useState, useRef } from 'react';
import { Upload, X, Loader2 } from 'lucide-react';
import { UploadedImage } from '@/types/pixverse';

interface ImageUploadProps {
  onImageUpload: (file: File) => Promise<UploadedImage>;
  onImageRemove: (imageId: number) => void;
  uploadedImages: UploadedImage[];
  maxImages?: number;
  title?: string;
  description?: string;
}

export default function ImageUpload({
  onImageUpload,
  onImageRemove,
  uploadedImages,
  maxImages = 10,
  title = "上传图片",
  description = "支持 PNG、JPEG、JPG、WEBP 格式，最大 20MB，尺寸不超过 4000x4000"
}: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const file = files[0];
    
    // 验证文件类型
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      alert('不支持的图片格式，请使用 PNG、JPEG、JPG 或 WEBP 格式');
      return;
    }

    // 验证文件大小
    const maxSize = 20 * 1024 * 1024; // 20MB
    if (file.size > maxSize) {
      alert('图片文件大小不能超过 20MB');
      return;
    }

    // 检查上传数量限制
    if (uploadedImages.length >= maxImages) {
      alert(`最多只能上传 ${maxImages} 张图片`);
      return;
    }

    setIsUploading(true);
    try {
      await onImageUpload(file);
    } catch (error) {
      console.error('上传失败:', error);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-medium text-gray-800 dark:text-white mb-2">{title}</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{description}</p>
      </div>

      {/* 上传区域 */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-all duration-200 ${
          dragOver
            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
            : 'border-gray-300 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500'
        } ${uploadedImages.length >= maxImages ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        onClick={() => uploadedImages.length < maxImages && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp"
          onChange={(e) => handleFileSelect(e.target.files)}
          className="hidden"
          disabled={uploadedImages.length >= maxImages}
        />
        
        {isUploading ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-gray-600 dark:text-gray-400">上传中...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Upload className="w-8 h-8 text-gray-400" />
            <p className="text-gray-600 dark:text-gray-400">
              {uploadedImages.length >= maxImages 
                ? `已达到最大上传数量 (${maxImages})`
                : '点击或拖拽图片到此处上传'
              }
            </p>
          </div>
        )}
      </div>

      {/* 已上传图片预览 */}
      {uploadedImages.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {uploadedImages.map((image) => (
            <div key={image.id} className="relative group">
              <div className="aspect-square bg-gray-100 dark:bg-slate-700 rounded-lg overflow-hidden">
                <img
                  src={image.url}
                  alt={image.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <button
                onClick={() => onImageRemove(image.id)}
                className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 truncate">
                {image.name}
              </div>
              <div className="text-xs text-blue-600 dark:text-blue-400">
                ID: {image.id}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}