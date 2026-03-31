import { NextRequest, NextResponse } from 'next/server';
import { dataStore } from '@/lib/store';
import { ApiResponse, Barrier } from '@/types';

// 获取所有道闸
export async function GET() {
  try {
    const barriers = dataStore.getBarriers();

    const response: ApiResponse<Barrier[]> = {
      success: true,
      data: barriers,
      message: `查询到 ${barriers.length} 个道闸`,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('查询道闸错误:', error);
    
    const response: ApiResponse = {
      success: false,
      error: '查询道闸失败',
    };

    return NextResponse.json(response, { status: 500 });
  }
}

// 控制道闸（开/关）
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { barrierId, action } = body;

    if (!barrierId || !action) {
      const response: ApiResponse = {
        success: false,
        error: '缺少必要参数',
      };
      return NextResponse.json(response, { status: 400 });
    }

    const barrier = dataStore.getBarrierById(barrierId);
    if (!barrier) {
      const response: ApiResponse = {
        success: false,
        error: '道闸不存在',
      };
      return NextResponse.json(response, { status: 404 });
    }

    // 模拟道闸控制
    // 实际应用中，这里应该通过 TCP/IP 或其他协议控制道闸设备
    const newStatus = action === 'open' ? 'open' : 'closed';
    
    // 模拟网络延迟
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const updatedBarrier = dataStore.updateBarrier(barrierId, {
      status: newStatus,
      lastActionAt: new Date(),
    });

    const response: ApiResponse<{
      barrier: Barrier;
      action: string;
      timestamp: Date;
    }> = {
      success: true,
      data: {
        barrier: updatedBarrier!,
        action,
        timestamp: new Date(),
      },
      message: `道闸已${action === 'open' ? '打开' : '关闭'}`,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('控制道闸错误:', error);
    
    const response: ApiResponse = {
      success: false,
      error: '控制道闸失败',
    };

    return NextResponse.json(response, { status: 500 });
  }
}
