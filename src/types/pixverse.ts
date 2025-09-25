// Pixverse API 类型定义

// 基础视频生成请求参数
export interface BaseVideoRequest {
  duration: 5 | 8;
  model: 'v3.5' | 'v4' | 'v4.5' | 'v5';
  motion_mode?: 'normal' | 'fast';
  negative_prompt?: string;
  prompt: string;
  quality: '360p' | '540p' | '720p' | '1080p';
  seed?: number;
  style?: 'anime' | '3d_animation' | 'clay' | 'comic' | 'cyberpunk';
  template_id?: number;
  camera_movement?: 'horizontal_left' | 'horizontal_right' | 'vertical_up' | 'vertical_down' | 
                   'zoom_in' | 'zoom_out' | 'crane_up' | 'quickly_zoom_in' | 'quickly_zoom_out' | 
                   'smooth_zoom_in' | 'camera_rotation' | 'robo_arm' | 'super_dolly_out' | 
                   'whip_pan' | 'hitchcock' | 'left_follow' | 'right_follow' | 'pan_left' | 
                   'pan_right' | 'fix_bg';
  sound_effect_switch?: boolean;
  sound_effect_content?: string;
  lip_sync_switch?: boolean;
  lip_sync_tts_content?: string;
  lip_sync_tts_speaker_id?: string;
}

// 文本生视频请求
export interface VideoGenerationRequest extends BaseVideoRequest {
  aspect_ratio: '16:9' | '4:3' | '1:1' | '3:4' | '9:16';
}

// 图片生视频请求
export interface ImageToVideoRequest extends BaseVideoRequest {
  img_id: number;
}

// 首尾帧生视频请求
export interface TransitionVideoRequest {
  prompt: string;
  model: 'v3.5' | 'v4' | 'v4.5' | 'v5';
  duration: 5 | 8;
  quality: '360p' | '540p' | '720p' | '1080p';
  motion_mode?: 'normal' | 'fast';
  seed?: number;
  first_frame_img: number;
  last_frame_img: number;
  negative_prompt?: string;
  sound_effect_switch?: boolean;
  sound_effect_content?: string;
  lip_sync_switch?: boolean;
  lip_sync_tts_content?: string;
  lip_sync_tts_speaker_id?: string;
}

// 参考图生视频请求
export interface FusionVideoRequest {
  image_references: Array<{
    type: 'subject' | 'background';
    img_id: number;
    ref_name: string;
  }>;
  prompt: string;
  model: 'v3.5' | 'v4' | 'v4.5' | 'v5';
  duration: 5 | 8;
  quality: '360p' | '540p' | '720p' | '1080p';
  aspect_ratio: '16:9' | '4:3' | '1:1' | '3:4' | '9:16';
  seed?: number;
}

export interface VideoGenerationResponse {
  ErrCode: number;
  ErrMsg: string;
  Resp: {
    video_id: number;
  };
}

export interface VideoStatusResponse {
  ErrCode: number;
  ErrMsg: string;
  Resp: {
    create_time: string;
    id: number;
    modify_time: string;
    negative_prompt: string;
    outputHeight: number;
    outputWidth: number;
    prompt: string;
    resolution_ratio: number;
    seed: number;
    size: number;
    status: number; // 1: 成功, 5: 生成中, 6: 已删除, 7: 内容审核失败, 8: 生成失败
    style: string;
    url: string;
  };
}

// 图片上传响应
export interface ImageUploadResponse {
  ErrCode: number;
  ErrMsg: string;
  Resp: {
    img_id: number;
    img_url: string;
  };
}

// 上传的图片信息
export interface UploadedImage {
  id: number;
  url: string;
  file: File;
  name: string;
}

export interface VideoTask {
  id: number;
  prompt: string;
  status: number;
  create_time: string;
  modify_time: string;
  url?: string;
  error_message?: string;
  type?: 'text' | 'image' | 'transition' | 'fusion'; // 生成类型
}

export interface BalanceResponse {
  ErrCode: number;
  ErrMsg: string;
  Resp: {
    account_id: number;
    credit_monthly: number;
    credit_package: number;
  };
}