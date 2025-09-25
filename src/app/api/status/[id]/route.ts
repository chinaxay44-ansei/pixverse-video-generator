import { NextRequest, NextResponse } from 'next/server';
import { PixverseAPI } from '@/lib/pixverse-api';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const videoId = parseInt(id);

    if (isNaN(videoId)) {
      return NextResponse.json(
        { error: '无效的视频ID' },
        { status: 400 }
      );
    }

    // 调用Pixverse API查询状态
    const result = await PixverseAPI.getVideoStatus(videoId);

    if (result.ErrCode !== 0) {
      return NextResponse.json(
        { error: result.ErrMsg || '查询失败' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.Resp
    });

  } catch (error: unknown) {
    console.error('状态查询错误:', error);
    
    const err = error as { response?: { status?: number }; message?: string };
    
    if (err.response?.status === 401) {
      return NextResponse.json(
        { error: 'API密钥无效，请检查配置' },
        { status: 401 }
      );
    }

    if (err.response?.status === 404) {
      return NextResponse.json(
        { error: '任务不存在或已被删除' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: err.message || '查询失败' },
      { status: 500 }
    );
  }
}