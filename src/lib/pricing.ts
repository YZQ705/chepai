import { dataStore } from './store';

// 计费规则
const PRICING = {
  freeMinutes: 15,         // 免费时长15分钟
  firstHourRate: 5,        // 首小时5元
  additionalHourRate: 3,   // 后续每小时3元
  dailyMaxRate: 50,        // 每日封顶50元
  nightDiscount: 0.8,      // 夜间8折 (22:00-06:00)
  nightStart: 22,          // 夜间开始时间
  nightEnd: 6,             // 夜间结束时间
  largeVehicleMultiplier: 1.6,  // 大型车辆1.6倍
  vipMultiplier: 2,        // VIP车位2倍
};

/**
 * 计算停车费用
 * @param entryTime 入场时间
 * @param exitTime 出场时间（默认当前时间）
 * @param isMonthly 是否月卡用户
 * @param monthlyExpiry 月卡过期时间
 * @param hourlyRate 车位每小时费率
 * @returns 费用（元）
 */
export function calculateParkingFee(
  entryTime: Date,
  exitTime: Date = new Date(),
  isMonthly: boolean = false,
  monthlyExpiry?: Date | string | undefined,
  hourlyRate: number = 5
): number {
  // 月卡用户且未过期，免费
  if (isMonthly && monthlyExpiry && new Date(monthlyExpiry) > exitTime) {
    return 0;
  }

  // 计算停车时长（分钟）
  const durationMs = exitTime.getTime() - new Date(entryTime).getTime();
  const durationMinutes = Math.ceil(durationMs / (1000 * 60));

  // 免费时长内
  if (durationMinutes <= PRICING.freeMinutes) {
    return 0;
  }

  // 扣除免费时长后的计费分钟数
  const chargeableMinutes = durationMinutes - PRICING.freeMinutes;
  const chargeableHours = Math.ceil(chargeableMinutes / 60);

  // 首小时按车位费率，后续每小时3元
  const firstHourRate = hourlyRate;
  const additionalHourRate = PRICING.additionalHourRate;

  let fee: number;
  if (chargeableHours <= 1) {
    fee = firstHourRate;
  } else {
    fee = firstHourRate + (chargeableHours - 1) * additionalHourRate;
  }

  // 每日封顶
  fee = Math.min(fee, PRICING.dailyMaxRate);

  // 四舍五入到两位小数
  return Math.round(fee * 100) / 100;
}

/**
 * 计算停车时长（分钟）
 */
export function calculateDuration(entryTime: Date, exitTime: Date = new Date()): number {
  const durationMs = exitTime.getTime() - new Date(entryTime).getTime();
  return Math.ceil(durationMs / (1000 * 60));
}

/**
 * 格式化时长
 */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}分钟`;
  if (mins === 0) return `${hours}小时`;
  return `${hours}小时${mins}分钟`;
}

/**
 * 获取停车记录的实时费用信息（用于停车中的记录）
 */
export function getRealtimeFeeInfo(record: { entryTime: Date | string; vehicleId: string; spaceId: string; fee?: number; status: string }) {
  const now = new Date();
  const entryTime = new Date(record.entryTime);
  const durationMinutes = calculateDuration(entryTime, now);

  // 已完成的记录直接返回存储的费用
  if (record.status === 'completed' && record.fee !== undefined) {
    return {
      fee: record.fee,
      durationMinutes,
      isFree: record.fee === 0,
    };
  }

  // 停车中的记录实时计算
  const vehicle = dataStore.getVehicleById(record.vehicleId);
  const space = dataStore.getParkingSpaceById(record.spaceId);
  const hourlyRate = space?.hourlyRate || 5;

  const fee = calculateParkingFee(
    entryTime,
    now,
    vehicle?.isMonthly || false,
    vehicle?.monthlyExpiry,
    hourlyRate
  );

  return {
    fee,
    durationMinutes,
    isFree: fee === 0,
    isMonthly: vehicle?.isMonthly && !!vehicle?.monthlyExpiry && new Date(vehicle.monthlyExpiry) > now,
  };
}
