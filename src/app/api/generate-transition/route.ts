import { NextRequest, NextResponse } from 'next/server';
import { PixverseAPI } from '@/lib/pixverse-api';
import { TransitionVideoRequest } from '@/types/pixverse';

export async function POST(request: NextRequest) {
  try {
    const body: TransitionVideoRequest = await request.json();

    // 参数验证
    if (!body.prompt || body.prompt.trim().length === 0) {
      return NextResponse.json(
        { error: '视频描述不能为空' },
        { status: 400 }
      );
    }

    if (!body.first_frame_img || !body.last_frame_img) {
      return NextResponse.json(
        { error: '请上传首帧和尾帧图片' },
        { status: 400 }
      );
    }

    if (body.prompt.length > 2048) {
      return NextResponse.json(
        { error: '视频描述不能超过2048个字符' },
        { status: 400 }
      );
    }

    if (body.negative_prompt && body.negative_prompt.length > 2048) {
      return NextResponse.json(
        { error: '负面提示词不能超过2048个字符' },
        { status: 400 }
      );
    }

    // 验证参数组合
    if (body.motion_mode === 'fast' && body.duration !== 5) {
      return NextResponse.json(
        { error: '快速模式只支持5秒时长' },
        { status: 400 }
      );
    }

    if (body.quality === '1080p' && body.duration === 8) {
      return NextResponse.json(
        { error: '1080p质量不支持8秒时长' },
        { status: 400 }
      );
    }

    if (body.quality === '1080p' && body.motion_mode === 'fast') {
      return NextResponse.json(
        { error: '1080p质量不支持快速模式' },
        { status: 400 }
      );
    }

    // 处理v5模型的参数 - v5模型不支持motion_mode，需要移除该参数
    const apiParams: Partial<TransitionVideoRequest> = { ...body };
    if (body.model === 'v5') {
      delete apiParams.motion_mode;
    }

    // 调用Pixverse API
    const result = await PixverseAPI.generateTransitionVideo(apiParams as TransitionVideoRequest);

    if (result.ErrCode !== 0) {
      return NextResponse.json(
        { error: result.ErrMsg || '生成失败' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      video_id: result.Resp.video_id,
      message: '首尾帧生视频任务已提交，正在生成中...'
    });

  } catch (error: unknown) {
    console.error('首尾帧生视频API调用错误:', error);
    
    const err = error as { response?: { status?: number }; message?: string };
    
    if (err.response?.status === 401) {
      return NextResponse.json(
        { error: 'API密钥无效，请检查配置' },
        { status: 401 }
      );
    }

    if (err.response?.status === 429) {
      return NextResponse.json(
        { error: '请求过于频繁，请稍后重试' },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { error: err.message || '服务器内部错误' },
      { status: 500 }
    );
  }
}