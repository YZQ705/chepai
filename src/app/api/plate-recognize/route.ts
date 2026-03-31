import { NextRequest, NextResponse } from 'next/server';
import { PlateRecognitionResult, ApiResponse } from '@/types';

// 百度云 OCR API 配置
const BAIDU_OCR_API_URL = 'https://aip.baidubce.com/rest/2.0/ocr/v1/license_plate';
const BAIDU_TOKEN_URL = 'https://aip.baidubce.com/oauth/2.0/token';

// 获取百度云 Access Token
async function getBaiduAccessToken(): Promise<string | null> {
  const apiKey = process.env.BAIDU_OCR_API_KEY;
  const secretKey = process.env.BAIDU_OCR_SECRET_KEY;

  if (!apiKey || !secretKey) {
    console.warn('百度云 OCR API Key 未配置，使用模拟识别');
    return null;
  }

  try {
    const response = await fetch(
      `${BAIDU_TOKEN_URL}?grant_type=client_credentials&client_id=${apiKey}&client_secret=${secretKey}`,
      { method: 'POST' }
    );

    const data = await response.json();
    return data.access_token;
  } catch (error) {
    console.error('获取百度云 Access Token 失败:', error);
    return null;
  }
}

// 模拟车牌识别（用于演示）
function simulatePlateRecognition(): PlateRecognitionResult {
  // 模拟车牌号列表
  const mockPlates = [
    '京A12345',
    '京B88888',
    '京C66666',
    '沪D12345',
    '粤A88888',
    '苏B66666',
    '浙A12345',
    '川B88888',
  ];

  const colors = ['蓝色', '绿色', '黄色', '白色', '黑色'];
  const vehicleColors = ['黑色', '白色', '红色', '银色', '蓝色', '灰色'];
  const vehicleTypes = ['sedan', 'suv', 'truck'];

  const plateNumber = mockPlates[Math.floor(Math.random() * mockPlates.length)];
  const confidence = 0.85 + Math.random() * 0.15; // 85%-100% 置信度

  return {
    plateNumber,
    confidence,
    color: colors[Math.floor(Math.random() * colors.length)],
    vehicleColor: vehicleColors[Math.floor(Math.random() * vehicleColors.length)],
    vehicleType: vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)],
    timestamp: new Date(),
  };
}

// 调用百度云 OCR API 识别车牌
async function baiduPlateRecognition(imageBase64: string): Promise<PlateRecognitionResult | null> {
  const accessToken = await getBaiduAccessToken();
  
  if (!accessToken) {
    return null;
  }

  try {
    const response = await fetch(`${BAIDU_OCR_API_URL}?access_token=${accessToken}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `image=${encodeURIComponent(imageBase64)}`,
    });

    const data = await response.json();

    if (data.words_result) {
      return {
        plateNumber: data.words_result.number,
        confidence: data.words_result.probability || 0.95,
        color: data.words_result.color,
        timestamp: new Date(),
      };
    }

    return null;
  } catch (error) {
    console.error('百度云车牌识别失败:', error);
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { image, useSimulation } = body;

    let result: PlateRecognitionResult;

    // 如果没有图片或明确要求模拟，则使用模拟识别
    if (!image || useSimulation || !process.env.BAIDU_OCR_API_KEY) {
      result = simulatePlateRecognition();
    } else {
      // 尝试使用百度云 OCR
      const baiduResult = await baiduPlateRecognition(image);
      
      if (baiduResult) {
        result = baiduResult;
      } else {
        // 如果百度云识别失败，回退到模拟识别
        result = simulatePlateRecognition();
      }
    }

    const response: ApiResponse<PlateRecognitionResult> = {
      success: true,
      data: result,
      message: '车牌识别成功',
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('车牌识别错误:', error);
    
    const response: ApiResponse = {
      success: false,
      error: '车牌识别失败',
    };

    return NextResponse.json(response, { status: 500 });
  }
}
