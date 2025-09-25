import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { 
  VideoGenerationRequest, 
  VideoGenerationResponse, 
  VideoStatusResponse, 
  BalanceResponse,
  ImageUploadResponse,
  ImageToVideoRequest,
  TransitionVideoRequest,
  FusionVideoRequest
} from '@/types/pixverse';

const API_BASE_URL = process.env.PIXVERSE_API_BASE_URL || 'https://app-api.pixverse.ai';
const API_KEY = process.env.PIXVERSE_API_KEY;

if (!API_KEY) {
  throw new Error('PIXVERSE_API_KEY environment variable is required');
}

// 创建axios实例
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'API-KEY': API_KEY,
  },
});

// 为每个请求生成唯一的trace ID
const generateTraceId = () => uuidv4();

export class PixverseAPI {
  /**
   * 文本生视频
   */
  static async generateTextToVideo(params: VideoGenerationRequest): Promise<VideoGenerationResponse> {
    try {
      const response = await apiClient.post('/openapi/v2/video/text/generate', params, {
        headers: {
          'Ai-trace-id': generateTraceId(),
        },
      });
      return response.data;
    } catch (error) {
      console.error('文本生视频API调用失败:', error);
      throw error;
    }
  }

  /**
   * 查询视频生成状态
   */
  static async getVideoStatus(videoId: number): Promise<VideoStatusResponse> {
    try {
      const response = await apiClient.get(`/openapi/v2/video/result/${videoId}`, {
        headers: {
          'Ai-trace-id': generateTraceId(),
        },
      });
      return response.data;
    } catch (error) {
      console.error('查询视频状态失败:', error);
      throw error;
    }
  }

  /**
   * 获取账户余额
   */
  static async getBalance(): Promise<BalanceResponse> {
    try {
      const response = await apiClient.get('/openapi/v2/account/balance', {
        headers: {
          'Ai-trace-id': generateTraceId(),
        },
      });
      return response.data;
    } catch (error) {
      console.error('获取账户余额失败:', error);
      throw error;
    }
  }

  /**
   * 上传图片
   */
  static async uploadImage(file: File): Promise<ImageUploadResponse> {
    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await apiClient.post('/openapi/v2/image/upload', formData, {
        headers: {
          'Ai-trace-id': generateTraceId(),
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('图片上传失败:', error);
      throw error;
    }
  }

  /**
   * 图片生视频
   */
  static async generateImageToVideo(params: ImageToVideoRequest): Promise<VideoGenerationResponse> {
    try {
      const response = await apiClient.post('/openapi/v2/video/img/generate', params, {
        headers: {
          'Ai-trace-id': generateTraceId(),
        },
      });
      return response.data;
    } catch (error) {
      console.error('图片生视频API调用失败:', error);
      throw error;
    }
  }

  /**
   * 首尾帧生视频
   */
  static async generateTransitionVideo(params: TransitionVideoRequest): Promise<VideoGenerationResponse> {
    try {
      const response = await apiClient.post('/openapi/v2/video/transition/generate', params, {
        headers: {
          'Ai-trace-id': generateTraceId(),
        },
      });
      return response.data;
    } catch (error) {
      console.error('首尾帧生视频API调用失败:', error);
      throw error;
    }
  }

  /**
   * 参考图生视频
   */
  static async generateFusionVideo(params: FusionVideoRequest): Promise<VideoGenerationResponse> {
    try {
      const response = await apiClient.post('/openapi/v2/video/fusion/generate', params, {
        headers: {
          'Ai-trace-id': generateTraceId(),
        },
      });
      return response.data;
    } catch (error) {
      console.error('参考图生视频API调用失败:', error);
      throw error;
    }
  }

  /**
   * 轮询视频生成状态直到完成
   */
  static async pollVideoStatus(
    videoId: number,
    onStatusUpdate?: (status: VideoStatusResponse) => void,
    maxAttempts: number = 60,
    intervalMs: number = 5000
  ): Promise<VideoStatusResponse> {
    let attempts = 0;
    
    while (attempts < maxAttempts) {
      try {
        const statusResponse = await this.getVideoStatus(videoId);
        
        if (onStatusUpdate) {
          onStatusUpdate(statusResponse);
        }

        // 状态码说明：1: 成功, 5: 生成中, 6: 已删除, 7: 内容审核失败, 8: 生成失败
        if (statusResponse.Resp.status === 1) {
          // 生成成功
          return statusResponse;
        } else if (statusResponse.Resp.status === 7 || statusResponse.Resp.status === 8) {
          // 生成失败
          throw new Error(`视频生成失败，状态码: ${statusResponse.Resp.status}`);
        }

        // 继续等待
        await new Promise(resolve => setTimeout(resolve, intervalMs));
        attempts++;
      } catch (error) {
        console.error(`轮询第${attempts + 1}次失败:`, error);
        attempts++;
        if (attempts >= maxAttempts) {
          throw error;
        }
        await new Promise(resolve => setTimeout(resolve, intervalMs));
      }
    }

    throw new Error('视频生成超时，请稍后重试');
  }
}

// 状态码映射
export const STATUS_MAP = {
  1: '生成成功',
  5: '生成中',
  6: '已删除',
  7: '内容审核失败',
  8: '生成失败',
} as const;

// 获取状态描述
export const getStatusText = (status: number): string => {
  return STATUS_MAP[status as keyof typeof STATUS_MAP] || '未知状态';
};