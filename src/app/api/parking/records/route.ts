import { NextRequest, NextResponse } from 'next/server';
import { dataStore } from '@/lib/store';
import { ApiResponse, ParkingRecord, PaginatedResponse } from '@/types';
import { getRealtimeFeeInfo, formatDuration } from '@/lib/pricing';

// 查询停车记录
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const plateNumber = searchParams.get('plateNumber');
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');

    let records = dataStore.getParkingRecords();

    // 过滤条件
    if (plateNumber) {
      records = records.filter(r => 
        r.plateNumber.toLowerCase().includes(plateNumber.toLowerCase())
      );
    }
    if (status) {
      records = records.filter(r => r.status === status);
    }

    // 按时间倒序排列
    records.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    // 分页
    const total = records.length;
    const totalPages = Math.ceil(total / pageSize);
    const startIndex = (page - 1) * pageSize;
    const paginatedRecords = records.slice(startIndex, startIndex + pageSize);

    // 为停车中的记录附加实时费用和时长信息
    const enrichedRecords = paginatedRecords.map(record => {
      if (record.status === 'active') {
        const feeInfo = getRealtimeFeeInfo(record);
        return {
          ...record,
          duration: feeInfo.durationMinutes,
          fee: feeInfo.fee,
          _isMonthly: feeInfo.isMonthly,
        };
      }
      return record;
    });

    const response: PaginatedResponse<ParkingRecord> = {
      data: enrichedRecords,
      total,
      page,
      pageSize,
      totalPages,
    };

    return NextResponse.json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error('查询停车记录错误:', error);
    
    const response: ApiResponse = {
      success: false,
      error: '查询停车记录失败',
    };

    return NextResponse.json(response, { status: 500 });
  }
}
