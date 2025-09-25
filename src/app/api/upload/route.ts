import { NextRequest, NextResponse } from 'next/server';
import { PixverseAPI } from '@/lib/pixverse-api';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('image') as File;

    if (!file) {
      return NextResponse.json(
        { error: '请选择要上传的图片' },
        { status: 400 }
      );
    }

    // 验证文件类型
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: '不支持的图片格式，请使用 PNG、JPEG、JPG 或 WEBP 格式' },
        { status: 400 }
      );
    }

    // 验证文件大小 (20MB)
    const maxSize = 20 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: '图片文件大小不能超过 20MB' },
        { status: 400 }
      );
    }

    // 调用Pixverse API上传图片
    const result = await PixverseAPI.uploadImage(file);

    if (result.ErrCode !== 0) {
      return NextResponse.json(
        { error: result.ErrMsg || '图片上传失败' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.Resp
    });

  } catch (error: unknown) {
    console.error('图片上传错误:', error);
    
    const err = error as { response?: { status?: number; data?: { err_code?: number } }; message?: string };
    
    if (err.response?.status === 500 && err.response?.data?.err_code === 500052) {
      return NextResponse.json(
        { error: '图片未过审，疑含敏感内容，请修改后重试' },
        { status: 400 }
      );
    }

    if (err.response?.status === 401) {
      return NextResponse.json(
        { error: 'API密钥无效，请检查配置' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: err.message || '图片上传失败' },
      { status: 500 }
    );
  }
}