import { NextRequest, NextResponse } from 'next/server';
import { dataStore, generateId } from '@/lib/store';
import { ApiResponse, ParkingSpace, PaginatedResponse } from '@/types';

// 获取所有停车位
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const floor = searchParams.get('floor');
    const zone = searchParams.get('zone');
    const status = searchParams.get('status');
    const type = searchParams.get('type');

    let spaces = dataStore.getParkingSpaces();

    // 过滤条件
    if (floor) {
      spaces = spaces.filter(s => s.floor === parseInt(floor));
    }
    if (zone) {
      spaces = spaces.filter(s => s.zone === zone);
    }
    if (status) {
      spaces = spaces.filter(s => s.status === status);
    }
    if (type) {
      spaces = spaces.filter(s => s.type === type);
    }

    const response: ApiResponse<ParkingSpace[]> = {
      success: true,
      data: spaces,
      message: `查询到 ${spaces.length} 个停车位`,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('查询停车位错误:', error);
    
    const response: ApiResponse = {
      success: false,
      error: '查询停车位失败',
    };

    return NextResponse.json(response, { status: 500 });
  }
}
