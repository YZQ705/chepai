import { NextResponse } from 'next/server';
import { dataStore } from '@/lib/store';
import { ApiResponse, ParkingStats } from '@/types';

// 获取停车场统计信息
export async function GET() {
  try {
    const stats = dataStore.getStats();

    const response: ApiResponse<ParkingStats> = {
      success: true,
      data: stats,
      message: '获取统计数据成功',
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('获取统计数据错误:', error);
    
    const response: ApiResponse = {
      success: false,
      error: '获取统计数据失败',
    };

    return NextResponse.json(response, { status: 500 });
  }
}
