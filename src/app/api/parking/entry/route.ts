import { NextRequest, NextResponse } from 'next/server';
import { dataStore } from '@/lib/store';
import { ApiResponse, ParkingRecord, Vehicle } from '@/types';

// 计算停车费用
function calculateParkingFee(
  entryTime: Date,
  exitTime: Date,
  vehicle: Vehicle | undefined,
  hourlyRate: number
): number {
  // 如果是月卡用户且未过期，免费
  if (vehicle?.isMonthly && vehicle.monthlyExpiry && new Date(vehicle.monthlyExpiry) > exitTime) {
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

  // 首小时 5 元，后续每小时 3 元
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

// 车辆入场
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { plateNumber, spaceId, entryImage, vehicleInfo } = body;

    if (!plateNumber) {
      const response: ApiResponse = {
        success: false,
        error: '车牌号不能为空',
      };
      return NextResponse.json(response, { status: 400 });
    }

    // 检查是否已有未完成的停车记录
    const existingRecord = dataStore.getActiveParkingRecordByPlate(plateNumber);
    if (existingRecord) {
      const response: ApiResponse = {
        success: false,
        error: '该车辆已有未完成的停车记录',
      };
      return NextResponse.json(response, { status: 400 });
    }

    // 查找或创建车辆信息
    let vehicle = dataStore.getVehicleByPlateNumber(plateNumber);
    if (!vehicle) {
      // 创建新车辆记录
      vehicle = dataStore.addVehicle({
        plateNumber,
        vehicleType: vehicleInfo?.vehicleType || 'sedan',
        color: vehicleInfo?.color,
        brand: vehicleInfo?.brand,
        isMonthly: false,
      });
    }

    // 查找停车位
    let space;
    if (spaceId) {
      space = dataStore.getParkingSpaceById(spaceId);
    } else {
      // 自动分配空闲车位
      space = dataStore.getParkingSpacesByStatus('available')[0];
    }

    if (!space) {
      const response: ApiResponse = {
        success: false,
        error: '没有可用停车位',
      };
      return NextResponse.json(response, { status: 400 });
    }

    if (space.status !== 'available') {
      const response: ApiResponse = {
        success: false,
        error: '该停车位不可用',
      };
      return NextResponse.json(response, { status: 400 });
    }

    // 创建停车记录
    const entryTime = new Date();
    const record = dataStore.addParkingRecord({
      vehicleId: vehicle.id,
      plateNumber: vehicle.plateNumber,
      spaceId: space.id,
      spaceNumber: space.spaceNumber,
      entryTime,
      status: 'active',
      paymentStatus: 'unpaid',
      entryImage,
    });

    // 更新停车位状态
    dataStore.updateParkingSpace(space.id, {
      status: 'occupied',
      currentVehicleId: vehicle.id,
    });

    const response: ApiResponse<{
      record: ParkingRecord;
      space: {
        id: string;
        spaceNumber: string;
        floor: number;
        zone: string;
      };
      vehicle: Vehicle;
    }> = {
      success: true,
      data: {
        record,
        space: {
          id: space.id,
          spaceNumber: space.spaceNumber,
          floor: space.floor,
          zone: space.zone,
        },
        vehicle,
      },
      message: '车辆入场成功',
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('车辆入场错误:', error);
    
    const response: ApiResponse = {
      success: false,
      error: '车辆入场失败',
    };

    return NextResponse.json(response, { status: 500 });
  }
}
