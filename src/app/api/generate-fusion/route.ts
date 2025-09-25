import { NextRequest, NextResponse } from 'next/server';
import { PixverseAPI } from '@/lib/pixverse-api';
import { FusionVideoRequest } from '@/types/pixverse';

export async function POST(request: NextRequest) {
  try {
    const body: FusionVideoRequest = await request.json();

    // 参数验证
    if (!body.prompt || body.prompt.trim().length === 0) {
      return NextResponse.json(
        { error: '视频描述不能为空' },
        { status: 400 }
      );
    }

    if (!body.image_references || body.image_references.length === 0) {
      return NextResponse.json(
        { error: '请至少上传一张参考图片' },
        { status: 400 }
      );
    }

    if (body.prompt.length > 2048) {
      return NextResponse.json(
        { error: '视频描述不能超过2048个字符' },
        { status: 400 }
      );
    }

    // 验证参考图片配置
    for (const ref of body.image_references) {
      if (!ref.img_id || !ref.ref_name || !ref.type) {
        return NextResponse.json(
          { error: '参考图片配置不完整' },
          { status: 400 }
        );
      }
      
      if (!['subject', 'background'].includes(ref.type)) {
        return NextResponse.json(
          { error: '参考图片类型只能是 subject 或 background' },
          { status: 400 }
        );
      }
    }

    // 验证提示词中是否包含参考名称
    const refNames = body.image_references.map(ref => `@${ref.ref_name}`);
    const hasValidReferences = refNames.some(name => body.prompt.includes(name));
    
    if (!hasValidReferences) {
      return NextResponse.json(
        { error: `提示词中需要包含参考名称，如: ${refNames.join(', ')}` },
        { status: 400 }
      );
    }

    // 调用Pixverse API
    const result = await PixverseAPI.generateFusionVideo(body);

    if (result.ErrCode !== 0) {
      return NextResponse.json(
        { error: result.ErrMsg || '生成失败' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      video_id: result.Resp.video_id,
      message: '参考图生视频任务已提交，正在生成中...'
    });

  } catch (error: unknown) {
    console.error('参考图生视频API调用错误:', error);
    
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