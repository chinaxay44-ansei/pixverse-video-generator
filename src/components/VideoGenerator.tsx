'use client';

import { useState, useEffect } from 'react';
import { Play, Loader2, Download, Clock, CheckCircle, XCircle, AlertCircle, History, Trash2, RefreshCw, Type, Image, Layers, Shuffle } from 'lucide-react';
import { VideoGenerationRequest, VideoTask, ImageToVideoRequest, TransitionVideoRequest, FusionVideoRequest, UploadedImage } from '@/types/pixverse';
import { LocalStorage } from '@/lib/storage';
import ImageUpload from './ImageUpload';
import VideoPlayer from './VideoPlayer';

type GenerationMode = 'text' | 'image' | 'transition' | 'fusion';

export default function VideoGenerator() {
  const [activeTab, setActiveTab] = useState<GenerationMode>('text');
  
  // 文本生视频表单数据
  const [textFormData, setTextFormData] = useState<VideoGenerationRequest>({
    aspect_ratio: '16:9',
    duration: 5,
    model: 'v3.5',
    motion_mode: 'normal',
    prompt: '',
    quality: '540p',
    seed: 0,
  });

  // 图片生视频表单数据
  const [imageFormData, setImageFormData] = useState<ImageToVideoRequest>({
    duration: 5,
    model: 'v3.5',
    motion_mode: 'normal',
    prompt: '',
    quality: '540p',
    seed: 0,
    img_id: 0,
  });

  // 首尾帧生视频表单数据
  const [transitionFormData, setTransitionFormData] = useState<TransitionVideoRequest>({
    prompt: '',
    model: 'v3.5',
    duration: 5,
    quality: '540p',
    first_frame_img: 0,
    last_frame_img: 0,
  });

  // 参考图生视频表单数据
  const [fusionFormData, setFusionFormData] = useState<FusionVideoRequest>({
    image_references: [],
    prompt: '',
    model: 'v3.5',
    duration: 5,
    quality: '540p',
    aspect_ratio: '16:9',
  });

  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentTask, setCurrentTask] = useState<VideoTask | null>(null);
  const [generationProgress, setGenerationProgress] = useState('');
  const [error, setError] = useState('');
  const [history, setHistory] = useState<VideoTask[]>([]);
  const [balance, setBalance] = useState<{ monthly: number; package: number } | null>(null);
  const [playingVideo, setPlayingVideo] = useState<{ url: string; id: number } | null>(null);

  // 加载历史记录和余额
  useEffect(() => {
    const loadedHistory = LocalStorage.getHistory();
    setHistory(loadedHistory);
    loadBalance();
  }, []);

  const loadBalance = async () => {
    try {
      const response = await fetch('/api/balance');
      const result = await response.json();
      if (response.ok) {
        setBalance({
          monthly: result.data.credit_monthly,
          package: result.data.credit_package,
        });
      }
    } catch (error) {
      console.error('获取余额失败:', error);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    switch (activeTab) {
      case 'text':
        setTextFormData(prev => ({ ...prev, [field]: value }));
        break;
      case 'image':
        setImageFormData(prev => ({ ...prev, [field]: value }));
        break;
      case 'transition':
        setTransitionFormData(prev => ({ ...prev, [field]: value }));
        break;
      case 'fusion':
        setFusionFormData(prev => ({ ...prev, [field]: value }));
        break;
    }
  };

  const getCurrentFormData = (): VideoGenerationRequest | ImageToVideoRequest | TransitionVideoRequest | FusionVideoRequest => {
    switch (activeTab) {
      case 'text': return textFormData;
      case 'image': return imageFormData;
      case 'transition': return transitionFormData;
      case 'fusion': return fusionFormData;
      default: return textFormData;
    }
  };

  const hasMotionMode = (data: any): data is { motion_mode?: string } => {
    return activeTab !== 'fusion';
  };

  const hasStyle = (data: any): data is { style?: string } => {
    return activeTab !== 'fusion';
  };

  const hasCameraMovement = (data: any): data is { camera_movement?: string } => {
    return activeTab !== 'fusion';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentData = getCurrentFormData();
    
    if (!currentData.prompt.trim()) {
      setError('请输入视频描述');
      return;
    }

    // 根据不同模式进行特定验证
    if (activeTab === 'image' && !imageFormData.img_id) {
      setError('请先上传图片');
      return;
    }

    if (activeTab === 'transition' && (!transitionFormData.first_frame_img || !transitionFormData.last_frame_img)) {
      setError('请上传首帧和尾帧图片');
      return;
    }

    if (activeTab === 'fusion' && fusionFormData.image_references.length === 0) {
      setError('请至少添加一张参考图片');
      return;
    }

    setIsGenerating(true);
    setError('');
    setGenerationProgress('正在提交生成任务...');

    try {
      let apiEndpoint = '';
      let requestBody = {};

      switch (activeTab) {
        case 'text':
          apiEndpoint = '/api/generate';
          requestBody = textFormData;
          break;
        case 'image':
          apiEndpoint = '/api/generate-image';
          requestBody = imageFormData;
          break;
        case 'transition':
          apiEndpoint = '/api/generate-transition';
          requestBody = transitionFormData;
          break;
        case 'fusion':
          apiEndpoint = '/api/generate-fusion';
          requestBody = fusionFormData;
          break;
      }

      // 调用对应的API
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || '生成失败');
      }

      setGenerationProgress('任务已提交，正在生成中...');
      
      // 创建任务记录
      const newTask: VideoTask = {
        id: result.video_id,
        prompt: currentData.prompt,
        status: 5,
        create_time: new Date().toISOString(),
        modify_time: new Date().toISOString(),
        type: activeTab,
      };
      
      setCurrentTask(newTask);
      setHistory(prev => [newTask, ...prev]);
      
      // 保存到本地存储
      LocalStorage.saveTask(newTask);

      // 开始轮询状态
      pollVideoStatus(result.video_id);
      
    } catch (err: any) {
      setError(err.message || '生成失败，请重试');
      setIsGenerating(false);
      setGenerationProgress('');
    }
  };

  const pollVideoStatus = async (videoId: number) => {
    const maxAttempts = 60; // 最多轮询5分钟
    let attempts = 0;

    const poll = async () => {
      try {
        const response = await fetch(`/api/status/${videoId}`);
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || '查询状态失败');
        }

        const statusData = result.data;
        
        // 更新任务状态
        const updatedTask = {
          id: videoId,
          prompt: statusData.prompt,
          status: statusData.status,
          create_time: statusData.create_time,
          modify_time: statusData.modify_time,
          url: statusData.url,
        };

        // 更新当前任务状态
        setCurrentTask(prev => prev ? updatedTask : null);

        // 更新历史记录
        setHistory(prev => prev.map(task => 
          task.id === videoId ? updatedTask : task
        ));

        // 保存到本地存储
        LocalStorage.saveTask(updatedTask);

        if (statusData.status === 1) {
          // 生成成功
          setGenerationProgress('视频生成完成！');
          setIsGenerating(false);
          return;
        } else if (statusData.status === 7) {
          // 内容审核失败
          throw new Error('内容审核失败，请修改您的描述');
        } else if (statusData.status === 8) {
          // 生成失败
          throw new Error('视频生成失败，请重试');
        }

        // 继续轮询
        attempts++;
        if (attempts < maxAttempts) {
          setGenerationProgress(`正在生成中... (${attempts}/${maxAttempts})`);
          setTimeout(poll, 5000); // 5秒后再次查询
        } else {
          throw new Error('生成超时，请稍后重试');
        }

      } catch (err: any) {
        setError(err.message || '查询状态失败');
        setIsGenerating(false);
        setGenerationProgress('');
      }
    };

    // 开始轮询
    setTimeout(poll, 2000); // 2秒后开始第一次查询
  };

  const handleQueryTask = async (taskId: number) => {
    try {
      setError('');
      const response = await fetch(`/api/status/${taskId}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || '查询失败');
      }

      const statusData = result.data;
      const updatedTask: VideoTask = {
        id: taskId,
        prompt: statusData.prompt,
        status: statusData.status,
        create_time: statusData.create_time,
        modify_time: statusData.modify_time,
        url: statusData.url,
      };

      // 更新历史记录
      setHistory(prev => prev.map(task => 
        task.id === taskId ? updatedTask : task
      ));

      // 保存到本地存储
      LocalStorage.saveTask(updatedTask);

    } catch (err: any) {
      setError(`查询任务 #${taskId} 失败: ${err.message}`);
    }
  };

  const handleDeleteTask = (taskId: number) => {
    LocalStorage.deleteTask(taskId);
    setHistory(prev => prev.filter(task => task.id !== taskId));
    if (currentTask?.id === taskId) {
      setCurrentTask(null);
    }
  };

  const handleClearHistory = () => {
    if (confirm('确定要清空所有历史记录吗？')) {
      LocalStorage.clearHistory();
      setHistory([]);
    }
  };

  const handleImageUpload = async (file: File) => {
    try {
      setError('');
      const formData = new FormData();
      formData.append('image', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || '图片上传失败');
      }

      const uploadedImage: UploadedImage = {
        id: result.data.img_id,
        url: result.data.img_url,
        file: file,
        name: file.name,
      };

      setUploadedImages(prev => [...prev, uploadedImage]);
      return uploadedImage;

    } catch (err: any) {
      setError(err.message || '图片上传失败');
      throw err;
    }
  };

  const handleRemoveImage = (imageId: number) => {
    setUploadedImages(prev => prev.filter(img => img.id !== imageId));
    
    // 清理相关表单数据
    if (activeTab === 'image' && imageFormData.img_id === imageId) {
      setImageFormData(prev => ({ ...prev, img_id: 0 }));
    }
    
    if (activeTab === 'transition') {
      if (transitionFormData.first_frame_img === imageId) {
        setTransitionFormData(prev => ({ ...prev, first_frame_img: 0 }));
      }
      if (transitionFormData.last_frame_img === imageId) {
        setTransitionFormData(prev => ({ ...prev, last_frame_img: 0 }));
      }
    }

    if (activeTab === 'fusion') {
      setFusionFormData(prev => ({
        ...prev,
        image_references: prev.image_references.filter(ref => ref.img_id !== imageId)
      }));
    }
  };

  const getStatusIcon = (status: number) => {
    switch (status) {
      case 1: return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 5: return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />;
      case 7: return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      case 8: return <XCircle className="w-5 h-5 text-red-500" />;
      default: return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusText = (status: number) => {
    switch (status) {
      case 1: return '生成成功';
      case 5: return '生成中';
      case 6: return '已删除';
      case 7: return '内容审核失败';
      case 8: return '生成失败';
      default: return '未知状态';
    }
  };

  return (
    <div className="space-y-8">
      {/* 右上角账户余额 */}
      {balance && (
        <div className="fixed top-4 right-4 z-50 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-3">
          <div className="flex items-center gap-3">
            <div className="text-xs">
              <div className="flex items-center gap-2">
                <span className="text-green-600 dark:text-green-400 font-medium">
                  {balance.monthly.toLocaleString()}
                </span>
                <span className="text-gray-500 dark:text-gray-400">月度</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-blue-600 dark:text-blue-400 font-medium">
                  {balance.package.toLocaleString()}
                </span>
                <span className="text-gray-500 dark:text-gray-400">购买</span>
              </div>
            </div>
            <button
              onClick={loadBalance}
              className="p-1 hover:bg-gray-100 dark:hover:bg-slate-700 rounded transition-colors duration-200"
              title="刷新余额"
            >
              <RefreshCw className="w-3 h-3 text-gray-600 dark:text-gray-400" />
            </button>
          </div>
        </div>
      )}

      {/* 生成表单 */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8">
        {/* 选项卡导航 */}
        <div className="flex flex-wrap gap-2 mb-8 border-b border-gray-200 dark:border-gray-700">
          {[
            { id: 'text', label: '文本生视频', icon: Type },
            { id: 'image', label: '图片生视频', icon: Image },
            { id: 'transition', label: '首尾帧生视频', icon: Shuffle },
            { id: 'fusion', label: '参考图生视频', icon: Layers },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as GenerationMode)}
              className={`flex items-center gap-2 px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
                activeTab === id
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6 flex items-center gap-2">
          <Play className="w-6 h-6 text-blue-600" />
          {activeTab === 'text' && '文本生视频'}
          {activeTab === 'image' && '图片生视频'}
          {activeTab === 'transition' && '首尾帧生视频'}
          {activeTab === 'fusion' && '参考图生视频'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 图片上传区域 */}
          {activeTab === 'image' && (
            <ImageUpload
              onImageUpload={async (file) => {
                const uploadedImage = await handleImageUpload(file);
                setImageFormData(prev => ({ ...prev, img_id: uploadedImage.id }));
                return uploadedImage;
              }}
              onImageRemove={handleRemoveImage}
              uploadedImages={uploadedImages}
              maxImages={1}
              title="上传图片"
              description="上传一张图片来生成视频"
            />
          )}

          {activeTab === 'transition' && (
            <div className="space-y-6">
              <ImageUpload
                onImageUpload={handleImageUpload}
                onImageRemove={handleRemoveImage}
                uploadedImages={uploadedImages}
                maxImages={2}
                title="上传首尾帧图片"
                description="上传两张图片作为视频的首帧和尾帧"
              />
              
              {/* 首尾帧选择 */}
              {uploadedImages.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      选择首帧图片 *
                    </label>
                    <select
                      value={transitionFormData.first_frame_img}
                      onChange={(e) => handleInputChange('first_frame_img', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white"
                      required
                    >
                      <option value={0}>请选择首帧图片</option>
                      {uploadedImages.map(img => (
                        <option key={img.id} value={img.id}>
                          {img.name} (ID: {img.id})
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      选择尾帧图片 *
                    </label>
                    <select
                      value={transitionFormData.last_frame_img}
                      onChange={(e) => handleInputChange('last_frame_img', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white"
                      required
                    >
                      <option value={0}>请选择尾帧图片</option>
                      {uploadedImages.map(img => (
                        <option key={img.id} value={img.id}>
                          {img.name} (ID: {img.id})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'fusion' && (
            <div className="space-y-6">
              <ImageUpload
                onImageUpload={handleImageUpload}
                onImageRemove={handleRemoveImage}
                uploadedImages={uploadedImages}
                maxImages={5}
                title="上传参考图片"
                description="上传参考图片，可以是主体或背景"
              />
              
              {/* 参考图片配置 */}
              {uploadedImages.length > 0 && (
                <div className="space-y-4">
                  <h4 className="text-md font-medium text-gray-800 dark:text-white">配置参考图片</h4>
                  {uploadedImages.map((image, index) => (
                    <div key={image.id} className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-slate-700 rounded-lg">
                      <img src={image.url} alt={image.name} className="w-16 h-16 object-cover rounded" />
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            类型
                          </label>
                          <select
                            value={fusionFormData.image_references.find(ref => ref.img_id === image.id)?.type || 'subject'}
                            onChange={(e) => {
                              const newRefs = [...fusionFormData.image_references];
                              const existingIndex = newRefs.findIndex(ref => ref.img_id === image.id);
                              const refData = {
                                type: e.target.value as 'subject' | 'background',
                                img_id: image.id,
                                ref_name: newRefs[existingIndex]?.ref_name || `ref${index + 1}`
                              };
                              
                              if (existingIndex >= 0) {
                                newRefs[existingIndex] = refData;
                              } else {
                                newRefs.push(refData);
                              }
                              
                              setFusionFormData(prev => ({ ...prev, image_references: newRefs }));
                            }}
                            className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm dark:bg-slate-600 dark:text-white"
                          >
                            <option value="subject">主体</option>
                            <option value="background">背景</option>
                          </select>
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            参考名称
                          </label>
                          <input
                            type="text"
                            value={fusionFormData.image_references.find(ref => ref.img_id === image.id)?.ref_name || `ref${index + 1}`}
                            onChange={(e) => {
                              const newRefs = [...fusionFormData.image_references];
                              const existingIndex = newRefs.findIndex(ref => ref.img_id === image.id);
                              const refData = {
                                type: (newRefs[existingIndex]?.type || 'subject') as 'subject' | 'background',
                                img_id: image.id,
                                ref_name: e.target.value
                              };
                              
                              if (existingIndex >= 0) {
                                newRefs[existingIndex] = refData;
                              } else {
                                newRefs.push(refData);
                              }
                              
                              setFusionFormData(prev => ({ ...prev, image_references: newRefs }));
                            }}
                            placeholder="如: dog, room"
                            className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm dark:bg-slate-600 dark:text-white"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {fusionFormData.image_references.length > 0 && (
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                      <p className="text-sm text-blue-700 dark:text-blue-300">
                        <strong>提示：</strong>在描述中使用 @ 符号引用图片，例如：
                        {fusionFormData.image_references.map(ref => `@${ref.ref_name}`).join(', ')}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 视频描述 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              视频描述 *
            </label>
            <textarea
              value={getCurrentFormData().prompt}
              onChange={(e) => handleInputChange('prompt', e.target.value)}
              placeholder={
                activeTab === 'text' ? "请描述您想要生成的视频内容..." :
                activeTab === 'image' ? "描述图片中的动作或变化..." :
                activeTab === 'transition' ? "描述从首帧到尾帧的转换过程..." :
                "使用@符号引用参考图片，如：@dog在@room里玩耍"
              }
              className="w-full h-32 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white resize-none"
              maxLength={2048}
              required
            />
            <div className="text-xs text-gray-500 mt-1">
              {getCurrentFormData().prompt.length}/2048 字符
            </div>
          </div>

          {/* 参数设置 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* 宽高比 - 仅文本生视频和参考图生视频显示 */}
            {(activeTab === 'text' || activeTab === 'fusion') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  宽高比
                </label>
                <select
                  value={activeTab === 'text' ? textFormData.aspect_ratio : fusionFormData.aspect_ratio}
                  onChange={(e) => handleInputChange('aspect_ratio', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white"
                >
                  <option value="16:9">16:9 (横屏)</option>
                  <option value="9:16">9:16 (竖屏)</option>
                  <option value="1:1">1:1 (正方形)</option>
                  <option value="4:3">4:3 (标准)</option>
                  <option value="3:4">3:4 (竖版标准)</option>
                </select>
              </div>
            )}

            {/* 时长 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                视频时长
              </label>
              <select
                value={getCurrentFormData().duration}
                onChange={(e) => handleInputChange('duration', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white"
              >
                <option value={5}>5秒</option>
                <option value={8}>8秒</option>
              </select>
            </div>

            {/* 质量 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                视频质量
              </label>
              <select
                value={getCurrentFormData().quality}
                onChange={(e) => handleInputChange('quality', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white"
              >
                <option value="360p">360p (快速)</option>
                <option value="540p">540p (标准)</option>
                <option value="720p">720p (高清)</option>
                <option value="1080p">1080p (超清)</option>
              </select>
            </div>

            {/* 模型版本 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                模型版本
              </label>
              <select
                value={getCurrentFormData().model}
                onChange={(e) => handleInputChange('model', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white"
              >
                <option value="v3.5">v3.5</option>
                <option value="v4">v4</option>
                <option value="v4.5">v4.5</option>
                <option value="v5">v5</option>
              </select>
            </div>

            {/* 运动模式 - v5模型和参考图生视频不支持 */}
            {activeTab !== 'fusion' && getCurrentFormData().model !== 'v5' ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  运动模式
                </label>
                <select
                  value={(getCurrentFormData() as any).motion_mode || 'normal'}
                  onChange={(e) => handleInputChange('motion_mode', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white"
                >
                  <option value="normal">正常</option>
                  <option value="fast">快速</option>
                </select>
              </div>
            ) : (
              <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  💡 {getCurrentFormData().model === 'v5' ? 'v5模型不支持运动模式参数' : '参考图生视频不支持运动模式参数'}，将使用默认设置
                </p>
              </div>
            )}

            {/* 风格 - 仅v3.5模型支持 */}
            {getCurrentFormData().model === 'v3.5' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  视频风格 (可选)
                </label>
                <select
                  value={(getCurrentFormData() as any).style || ''}
                  onChange={(e) => handleInputChange('style', e.target.value || undefined)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white"
                >
                  <option value="">默认风格</option>
                  <option value="anime">动漫</option>
                  <option value="3d_animation">3D动画</option>
                  <option value="clay">粘土</option>
                  <option value="comic">漫画</option>
                  <option value="cyberpunk">赛博朋克</option>
                </select>
              </div>
            )}

            {/* 相机运动 - 仅v4/v4.5模型支持，参考图生视频不支持 */}
            {activeTab !== 'fusion' && (getCurrentFormData().model === 'v4' || getCurrentFormData().model === 'v4.5') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  相机运动 (可选)
                </label>
                <select
                  value={(getCurrentFormData() as any).camera_movement || ''}
                  onChange={(e) => handleInputChange('camera_movement', e.target.value || undefined)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white"
                >
                  <option value="">无相机运动</option>
                  <optgroup label="水平运动">
                    <option value="horizontal_left">水平向左</option>
                    <option value="horizontal_right">水平向右</option>
                    <option value="pan_left">平移向左</option>
                    <option value="pan_right">平移向右</option>
                  </optgroup>
                  <optgroup label="垂直运动">
                    <option value="vertical_up">垂直向上</option>
                    <option value="vertical_down">垂直向下</option>
                    <option value="crane_up">升降向上</option>
                  </optgroup>
                  <optgroup label="缩放运动">
                    <option value="zoom_in">缩放拉近</option>
                    <option value="zoom_out">缩放拉远</option>
                    <option value="quickly_zoom_in">快速拉近</option>
                    <option value="quickly_zoom_out">快速拉远</option>
                    <option value="smooth_zoom_in">平滑拉近</option>
                  </optgroup>
                  <optgroup label="特殊运动">
                    <option value="camera_rotation">相机旋转</option>
                    <option value="robo_arm">机械臂运动</option>
                    <option value="super_dolly_out">超级推拉</option>
                    <option value="whip_pan">快速摇摆</option>
                    <option value="hitchcock">希区柯克效果</option>
                    <option value="left_follow">左跟随</option>
                    <option value="right_follow">右跟随</option>
                    <option value="fix_bg">固定背景</option>
                  </optgroup>
                </select>
              </div>
            )}
          </div>

          {/* 负面提示词 - 首尾帧和其他模式支持 */}
          {activeTab !== 'fusion' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                负面提示词 (可选)
              </label>
              <textarea
                value={(getCurrentFormData() as any).negative_prompt || ''}
                onChange={(e) => handleInputChange('negative_prompt', e.target.value)}
                placeholder="描述您不希望在视频中出现的内容..."
                className="w-full h-20 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white resize-none"
                maxLength={2048}
              />
            </div>
          )}

          {/* 随机种子 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              随机种子 (可选)
            </label>
            <input
              type="number"
              value={(getCurrentFormData() as any).seed || ''}
              onChange={(e) => handleInputChange('seed', e.target.value ? parseInt(e.target.value) : undefined)}
              placeholder="留空则随机生成"
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white"
              min={0}
              max={2147483647}
            />
          </div>

          {/* 高级功能 */}
          <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
            <h4 className="text-lg font-medium text-gray-800 dark:text-white mb-4">高级功能 (可选)</h4>
            
            <div className="space-y-4">
              {/* 音效功能 */}
              <div className="flex items-start gap-4">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="sound_effect_switch"
                    checked={(getCurrentFormData() as any).sound_effect_switch || false}
                    onChange={(e) => handleInputChange('sound_effect_switch', e.target.checked)}
                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                  />
                  <label htmlFor="sound_effect_switch" className="ml-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                    启用音效
                  </label>
                </div>
                
                {(getCurrentFormData() as any).sound_effect_switch && (
                  <div className="flex-1">
                    <input
                      type="text"
                      value={(getCurrentFormData() as any).sound_effect_content || ''}
                      onChange={(e) => handleInputChange('sound_effect_content', e.target.value)}
                      placeholder="描述想要的音效，留空则自动生成"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white text-sm"
                    />
                  </div>
                )}
              </div>

              {/* 配音功能 */}
              <div className="flex items-start gap-4">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="lip_sync_switch"
                    checked={(getCurrentFormData() as any).lip_sync_switch || false}
                    onChange={(e) => handleInputChange('lip_sync_switch', e.target.checked)}
                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                  />
                  <label htmlFor="lip_sync_switch" className="ml-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                    启用配音
                  </label>
                </div>
                
                {(getCurrentFormData() as any).lip_sync_switch && (
                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      value={(getCurrentFormData() as any).lip_sync_tts_content || ''}
                      onChange={(e) => handleInputChange('lip_sync_tts_content', e.target.value)}
                      placeholder="输入配音文本 (约140字符)"
                      maxLength={140}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white text-sm"
                    />
                    <input
                      type="text"
                      value={(getCurrentFormData() as any).lip_sync_tts_speaker_id || ''}
                      onChange={(e) => handleInputChange('lip_sync_tts_speaker_id', e.target.value)}
                      placeholder="TTS说话人ID (可选)"
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white text-sm"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 错误提示 */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
              <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
                <XCircle className="w-5 h-5" />
                <span className="font-medium">错误</span>
              </div>
              <p className="text-red-600 dark:text-red-300 mt-1">{error}</p>
            </div>
          )}

          {/* 生成进度 */}
          {generationProgress && (
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="font-medium">生成中</span>
              </div>
              <p className="text-blue-600 dark:text-blue-300 mt-1">{generationProgress}</p>
            </div>
          )}

          {/* 提交按钮 */}
          <button
            type="submit"
            disabled={isGenerating || !getCurrentFormData().prompt.trim()}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-medium py-4 px-6 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 disabled:cursor-not-allowed"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                生成中...
              </>
            ) : (
              <>
                <Play className="w-5 h-5" />
                {activeTab === 'text' && '开始生成视频'}
                {activeTab === 'image' && '开始图片生视频'}
                {activeTab === 'transition' && '开始首尾帧生视频'}
                {activeTab === 'fusion' && '开始参考图生视频'}
              </>
            )}
          </button>
        </form>
      </div>

      {/* 当前任务状态 */}
      {currentTask && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8">
          <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4">当前任务</h3>
          <div className="space-y-4">
            <div className="flex items-start gap-4 p-4 bg-gray-50 dark:bg-slate-700 rounded-lg">
              <div className="flex-shrink-0 mt-1">
                {getStatusIcon(currentTask.status)}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-800 dark:text-white">
                      任务 #{currentTask.id}
                    </span>
                    {currentTask.type && (
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        currentTask.type === 'text' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' :
                        currentTask.type === 'image' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' :
                        currentTask.type === 'transition' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' :
                        'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300'
                      }`}>
                        {currentTask.type === 'text' ? '文本生视频' : 
                         currentTask.type === 'image' ? '图片生视频' :
                         currentTask.type === 'transition' ? '首尾帧生视频' : '参考图生视频'}
                      </span>
                    )}
                  </div>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {getStatusText(currentTask.status)}
                  </span>
                </div>
                <p className="text-gray-600 dark:text-gray-300 text-sm mb-2">
                  {currentTask.prompt}
                </p>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  创建时间: {new Date(currentTask.create_time).toLocaleString('zh-CN')}
                </div>
                {currentTask.status === 1 && currentTask.url && (
                  <div className="mt-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setPlayingVideo({ url: currentTask.url!, id: currentTask.id })}
                        className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
                      >
                        <Play className="w-4 h-4" />
                        播放视频
                      </button>
                      <button
                        onClick={() => {
                          const link = document.createElement('a');
                          link.href = currentTask.url!;
                          link.download = `video_${currentTask.id}.mp4`;
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                        }}
                        className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        下载视频
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 历史记录 */}
      {history.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <History className="w-5 h-5" />
              历史记录 ({history.length})
            </h3>
            <button
              onClick={handleClearHistory}
              className="text-red-600 hover:text-red-700 px-3 py-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-sm flex items-center gap-1"
            >
              <Trash2 className="w-4 h-4" />
              清空记录
            </button>
          </div>
          <div className="space-y-3">
            {history.slice(0, 10).map((task) => (
              <div key={task.id} className="flex gap-4 p-4 bg-gray-50 dark:bg-slate-700 rounded-lg">
                {/* 视频封面预览 */}
                <div className="flex-shrink-0">
                  {task.status === 1 && task.url ? (
                    <div className="relative w-24 h-16 bg-gray-200 dark:bg-slate-600 rounded overflow-hidden">
                      <video
                        src={task.url}
                        className="w-full h-full object-cover"
                        muted
                        preload="metadata"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
                        <Play className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  ) : (
                    <div className="w-24 h-16 bg-gray-200 dark:bg-slate-600 rounded flex items-center justify-center">
                      {getStatusIcon(task.status)}
                    </div>
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-800 dark:text-white text-sm">
                        #{task.id}
                      </span>
                      {task.type && (
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          task.type === 'text' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' :
                          task.type === 'image' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' :
                          task.type === 'transition' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' :
                          'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300'
                        }`}>
                          {task.type === 'text' ? '文本' : 
                           task.type === 'image' ? '图片' :
                           task.type === 'transition' ? '首尾帧' : '参考图'}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {getStatusText(task.status)}
                    </span>
                  </div>
                  <p className="text-gray-600 dark:text-gray-300 text-sm truncate">
                    {task.prompt}
                  </p>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {new Date(task.create_time).toLocaleString('zh-CN')}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleQueryTask(task.id)}
                    className="flex-shrink-0 bg-gray-600 hover:bg-gray-700 text-white p-2 rounded-lg transition-colors"
                    title="刷新状态"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  
                  {task.status === 1 && task.url && (
                      <>
                        <button
                          onClick={() => setPlayingVideo({ url: task.url!, id: task.id })}
                          className="flex-shrink-0 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition-colors"
                          title="播放视频"
                        >
                          <Play className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            const link = document.createElement('a');
                            link.href = task.url!;
                            link.download = `video_${task.id}.mp4`;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }}
                          className="flex-shrink-0 bg-green-600 hover:bg-green-700 text-white p-2 rounded-lg transition-colors"
                          title="下载视频"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  
                  <button
                    onClick={() => handleDeleteTask(task.id)}
                    className="flex-shrink-0 bg-red-600 hover:bg-red-700 text-white p-2 rounded-lg transition-colors"
                    title="删除记录"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 视频播放器 */}
      {playingVideo && (
        <VideoPlayer
          videoUrl={playingVideo.url}
          videoId={playingVideo.id}
          onClose={() => setPlayingVideo(null)}
        />
      )}
    </div>
  );
}