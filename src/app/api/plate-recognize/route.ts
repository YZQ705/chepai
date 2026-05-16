import { NextRequest, NextResponse } from 'next/server';
import { PlateRecognitionResult, ApiResponse } from '@/types';

// 百度云 OCR API 配置
const BAIDU_OCR_API_URL = 'https://aip.baidubce.com/rest/2.0/ocr/v1/license_plate';
const BAIDU_TOKEN_URL = 'https://aip.baidubce.com/oauth/2.0/token';

// 缓存 Access Token
let cachedToken: { token: string; expiry: number } | null = null;

// 获取百度云 Access Token
async function getBaiduAccessToken(): Promise<string | null> {
  const apiKey = process.env.BAIDU_OCR_API_KEY;
  const secretKey = process.env.BAIDU_OCR_SECRET_KEY;

  if (!apiKey || !secretKey) {
    console.warn('百度云 OCR API Key 未配置，使用模拟识别');
    return null;
  }

  // 检查缓存是否有效（提前5分钟刷新）
  if (cachedToken && cachedToken.expiry > Date.now() + 5 * 60 * 1000) {
    return cachedToken.token;
  }

  try {
    const response = await fetch(
      `${BAIDU_TOKEN_URL}?grant_type=client_credentials&client_id=${apiKey}&client_secret=${secretKey}`,
      { method: 'POST' }
    );

    const data = await response.json();
    
    if (data.access_token) {
      // 缓存 token（30天有效期，但提前刷新）
      cachedToken = {
        token: data.access_token,
        expiry: Date.now() + (data.expires_in - 300) * 1000,
      };
      return data.access_token;
    }
    
    console.error('获取 Access Token 失败:', data);
    return null;
  } catch (error) {
    console.error('获取百度云 Access Token 失败:', error);
    return null;
  }
}

// 模拟车牌识别（用于演示）
function simulatePlateRecognition(): PlateRecognitionResult {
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
  const confidence = 0.85 + Math.random() * 0.15;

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
    // 移除 base64 前缀（如果有）
    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    
    const response = await fetch(`${BAIDU_OCR_API_URL}?access_token=${accessToken}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `image=${encodeURIComponent(base64Data)}&multi_detect=false`,
    });

    const data = await response.json();
    console.log('百度云 OCR 响应:', JSON.stringify(data, null, 2));

    // 百度云车牌识别返回的 words_result 是对象，不是数组
    if (data.words_result && data.words_result.number) {
      // probability 是数组，取平均值
      const probabilities = data.words_result.probability;
      const avgConfidence = probabilities 
        ? probabilities.reduce((a: number, b: number) => a + b, 0) / probabilities.length 
        : 0.95;

      // 颜色映射
      const colorMap: Record<string, string> = {
        'blue': '蓝色',
        'yellow': '黄色',
        'green': '绿色',
        'white': '白色',
        'black': '黑色',
      };

      const result: PlateRecognitionResult = {
        plateNumber: data.words_result.number,
        confidence: avgConfidence,
        color: colorMap[data.words_result.color] || data.words_result.color || '蓝色',
        vehicleColor: '未知',  // 百度云车牌识别不返回车身颜色
        vehicleType: '未知',   // 百度云车牌识别不返回车型
        timestamp: new Date(),
      };

      return result;
    }

    // 如果识别失败，返回错误信息
    if (data.error_code) {
      console.error('百度云 OCR 错误:', data.error_code, data.error_msg);
    }

    return null;
  } catch (error) {
    console.error('百度云车牌识别失败:', error);
    return null;
  }
}

// 增加 API 路由请求体大小限制，支持大图片上传
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb',
    },
  },
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { image, useSimulation } = body;

    console.log('[plate-recognize] 收到请求, useSimulation:', useSimulation, '图片数据长度:', image?.length || 0);

    let result: PlateRecognitionResult;
    let usedBaiduOcr = false;

    // 如果明确要求模拟，则使用模拟识别
    if (useSimulation) {
      console.log('[plate-recognize] 使用模拟识别');
      result = simulatePlateRecognition();
    } else if (image) {
      // 尝试使用百度云 OCR
      console.log('[plate-recognize] 尝试百度云 OCR 识别...');
      const baiduResult = await baiduPlateRecognition(image);
      
      if (baiduResult) {
        console.log('[plate-recognize] 百度云 OCR 识别成功:', baiduResult.plateNumber);
        result = baiduResult;
        usedBaiduOcr = true;
      } else {
        // 如果百度云识别失败，回退到模拟识别
        console.warn('[plate-recognize] 百度云 OCR 失败，回退到模拟识别');
        result = simulatePlateRecognition();
      }
    } else {
      // 没有图片时使用模拟识别
      console.log('[plate-recognize] 无图片，使用模拟识别');
      result = simulatePlateRecognition();
    }

    const response: ApiResponse<PlateRecognitionResult & { usedBaiduOcr?: boolean }> = {
      success: true,
      data: {
        ...result,
        usedBaiduOcr,
      },
      message: usedBaiduOcr ? '百度云车牌识别成功' : '车牌识别成功（模拟模式）',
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
