import { NextRequest, NextResponse } from 'next/server';
import { dataStore } from '@/lib/store';
import { ApiResponse, ParkingRecord } from '@/types';

// 计算停车费用
function calculateParkingFee(
  entryTime: Date,
  exitTime: Date,
  isMonthly: boolean,
  monthlyExpiry: Date | undefined,
  hourlyRate: number
): number {
  // 如果是月卡用户且未过期，免费
  if (isMonthly && monthlyExpiry && new Date(monthlyExpiry) > exitTime) {
    return 0;
  }

  // 计算停车时长（分钟）
  const durationMs = exitTime.getTime() - entryTime.getTime();
  const durationMinutes = Math.ceil(durationMs / (1000 * 60));
  
  // 免费时长（15分钟）
  const freeMinutes = 15;
  if (durationMinutes <= freeMinutes) {
    return 0;
  }

  // 计费时长（扣除免费时长）
  const chargeableMinutes = durationMinutes - freeMinutes;
  const chargeableHours = Math.ceil(chargeableMinutes / 60);

  // 首小时按车位费率，后续每小时按60%计算
  const firstHourRate = hourlyRate;
  const additionalHourRate = hourlyRate * 0.6;
  
  if (chargeableHours <= 1) {
    return firstHourRate;
  } else {
    const fee = firstHourRate + (chargeableHours - 1) * additionalHourRate;
    // 每日封顶 50 元
    return Math.min(fee, 50);
  }
}

// 车辆出场
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { plateNumber, exitImage, paymentMethod } = body;

    if (!plateNumber) {
      const response: ApiResponse = {
        success: false,
        error: '车牌号不能为空',
      };
      return NextResponse.json(response, { status: 400 });
    }

    // 查找未完成的停车记录
    const record = dataStore.getActiveParkingRecordByPlate(plateNumber);
    if (!record) {
      const response: ApiResponse = {
        success: false,
        error: '未找到该车辆的停车记录',
      };
      return NextResponse.json(response, { status: 404 });
    }

    // 获取车辆信息
    const vehicle = dataStore.getVehicleById(record.vehicleId);
    
    // 获取停车位信息
    const space = dataStore.getParkingSpaceById(record.spaceId);
    if (!space) {
      const response: ApiResponse = {
        success: false,
        error: '停车位信息不存在',
      };
      return NextResponse.json(response, { status: 404 });
    }

    // 计算出场时间和费用
    const exitTime = new Date();
    const fee = calculateParkingFee(
      record.entryTime,
      exitTime,
      vehicle?.isMonthly || false,
      vehicle?.monthlyExpiry,
      space.hourlyRate
    );

    // 计算停车时长
    const durationMs = exitTime.getTime() - new Date(record.entryTime).getTime();
    const durationMinutes = Math.ceil(durationMs / (1000 * 60));

    // 更新停车记录
    const updatedRecord = dataStore.updateParkingRecord(record.id, {
      exitTime,
      duration: durationMinutes,
      fee,
      status: 'completed',
      paymentStatus: fee === 0 ? 'paid' : 'unpaid',
      paymentMethod: fee === 0 ? undefined : paymentMethod,
      exitImage,
    });

    // 更新停车位状态
    dataStore.updateParkingSpace(space.id, {
      status: 'available',
      currentVehicleId: undefined,
    });

    const response: ApiResponse<{
      record: ParkingRecord;
      vehicle: typeof vehicle;
      space: {
        spaceNumber: string;
        floor: number;
        zone: string;
      };
      summary: {
        duration: number;
        durationText: string;
        fee: number;
        isFree: boolean;
      };
    }> = {
      success: true,
      data: {
        record: updatedRecord!,
        vehicle,
        space: {
          spaceNumber: space.spaceNumber,
          floor: space.floor,
          zone: space.zone,
        },
        summary: {
          duration: durationMinutes,
          durationText: formatDuration(durationMinutes),
          fee,
          isFree: fee === 0,
        },
      },
      message: '车辆出场成功',
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('车辆出场错误:', error);
    
    const response: ApiResponse = {
      success: false,
      error: '车辆出场失败',
    };

    return NextResponse.json(response, { status: 500 });
  }
}

// 格式化时长
function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours === 0) {
    return `${mins}分钟`;
  } else if (mins === 0) {
    return `${hours}小时`;
  } else {
    return `${hours}小时${mins}分钟`;
  }
}

// 支付停车费
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { recordId, paymentMethod } = body;

    if (!recordId || !paymentMethod) {
      const response: ApiResponse = {
        success: false,
        error: '缺少必要参数',
      };
      return NextResponse.json(response, { status: 400 });
    }

    const record = dataStore.getParkingRecordById(recordId);
    if (!record) {
      const response: ApiResponse = {
        success: false,
        error: '停车记录不存在',
      };
      return NextResponse.json(response, { status: 404 });
    }

    if (record.paymentStatus === 'paid') {
      const response: ApiResponse = {
        success: false,
        error: '该记录已支付',
      };
      return NextResponse.json(response, { status: 400 });
    }

    // 更新支付状态
    const updatedRecord = dataStore.updateParkingRecord(recordId, {
      paymentStatus: 'paid',
      paymentMethod,
    });

    const response: ApiResponse<ParkingRecord> = {
      success: true,
      data: updatedRecord!,
      message: '支付成功',
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('支付错误:', error);
    
    const response: ApiResponse = {
      success: false,
      error: '支付失败',
    };

    return NextResponse.json(response, { status: 500 });
  }
}
