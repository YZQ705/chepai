import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types';

// 测试百度云 OCR 连接
export async function GET() {
  const apiKey = process.env.BAIDU_OCR_API_KEY;
  const secretKey = process.env.BAIDU_OCR_SECRET_KEY;

  if (!apiKey || !secretKey) {
    const response: ApiResponse = {
      success: false,
      error: '百度云 OCR API Key 未配置',
    };
    return NextResponse.json(response, { status: 400 });
  }

  try {
    // 测试获取 Access Token
    const tokenResponse = await fetch(
      `https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=${apiKey}&client_secret=${secretKey}`,
      { method: 'POST' }
    );

    const tokenData = await tokenResponse.json();

    if (tokenData.access_token) {
      const response: ApiResponse<{
        status: 'connected';
        tokenPreview: string;
        expiresIn: number;
        scope: string;
      }> = {
        success: true,
        data: {
          status: 'connected',
          tokenPreview: tokenData.access_token.substring(0, 20) + '...',
          expiresIn: tokenData.expires_in,
          scope: tokenData.scope,
        },
        message: '百度云 OCR API 连接成功',
      };
      return NextResponse.json(response);
    } else {
      const response: ApiResponse = {
        success: false,
        error: tokenData.error_description || '获取 Access Token 失败',
      };
      return NextResponse.json(response, { status: 400 });
    }
  } catch (error) {
    console.error('测试百度云 OCR 连接失败:', error);
    const response: ApiResponse = {
      success: false,
      error: '连接百度云 OCR API 失败',
    };
    return NextResponse.json(response, { status: 500 });
  }
}
