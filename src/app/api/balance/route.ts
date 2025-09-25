import { NextRequest, NextResponse } from 'next/server';
import { PixverseAPI } from '@/lib/pixverse-api';

export async function GET() {
  try {
    // 调用Pixverse API查询余额
    const result = await PixverseAPI.getBalance();

    if (result.ErrCode !== 0) {
      return NextResponse.json(
        { error: result.ErrMsg || '查询余额失败' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.Resp
    });

  } catch (error: unknown) {
    console.error('余额查询错误:', error);
    
    const err = error as { response?: { status?: number }; message?: string };
    
    if (err.response?.status === 401) {
      return NextResponse.json(
        { error: 'API密钥无效，请检查配置' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: err.message || '查询失败' },
      { status: 500 }
    );
  }
}