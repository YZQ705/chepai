// 智能停车场管理系统 - 类型定义

// 车辆信息
export interface Vehicle {
  id: string;
  plateNumber: string; // 车牌号
  vehicleType: 'sedan' | 'suv' | 'truck' | 'motorcycle'; // 车辆类型
  color?: string; // 车身颜色
  brand?: string; // 品牌
  ownerName?: string; // 车主姓名
  ownerPhone?: string; // 车主电话
  isMonthly: boolean; // 是否月卡用户
  monthlyExpiry?: Date; // 月卡到期时间
  createdAt: Date;
  updatedAt: Date;
}

// 停车位状态
export type ParkingSpaceStatus = 'available' | 'occupied' | 'reserved' | 'maintenance';

// 停车位类型
export type ParkingSpaceType = 'standard' | 'large' | 'vip' | 'disabled';

// 停车位信息
export interface ParkingSpace {
  id: string;
  spaceNumber: string; // 车位编号
  floor: number; // 楼层
  zone: string; // 区域（A区、B区等）
  type: ParkingSpaceType; // 车位类型
  status: ParkingSpaceStatus; // 状态
  currentVehicleId?: string; // 当前停放的车辆ID
  hourlyRate: number; // 每小时费率
  coordinates?: {
    x: number;
    y: number;
  }; // 在地图上的坐标
  createdAt: Date;
  updatedAt: Date;
}

// 停车记录状态
export type ParkingRecordStatus = 'active' | 'completed' | 'cancelled';

// 停车记录
export interface ParkingRecord {
  id: string;
  vehicleId: string; // 车辆ID
  plateNumber: string; // 车牌号（冗余，方便查询）
  spaceId: string; // 停车位ID
  spaceNumber: string; // 车位编号（冗余）
  entryTime: Date; // 入场时间
  exitTime?: Date; // 出场时间
  duration?: number; // 停车时长（分钟）
  fee?: number; // 费用
  status: ParkingRecordStatus;
  paymentStatus: 'unpaid' | 'paid' | 'refunded'; // 支付状态
  paymentMethod?: 'cash' | 'wechat' | 'alipay' | 'card'; // 支付方式
  entryImage?: string; // 入场照片
  exitImage?: string; // 出场照片
  notes?: string; // 备注
  createdAt: Date;
  updatedAt: Date;
}

// 计费规则类型
export type PricingRuleType = 'standard' | 'night' | 'weekend' | 'holiday' | 'monthly';

// 计费规则
export interface PricingRule {
  id: string;
  name: string;
  type: PricingRuleType;
  description?: string;
  
  // 时间范围
  startTime?: string; // 开始时间（HH:mm格式）
  endTime?: string; // 结束时间（HH:mm格式）
  
  // 费率设置
  firstHourRate: number; // 首小时费率
  additionalHourRate: number; // 后续每小时费率
  dailyMaxRate?: number; // 每日封顶费用
  freeMinutes: number; // 免费时长（分钟）
  
  // 适用车型
  applicableVehicleTypes: Vehicle['vehicleType'][];
  
  isActive: boolean; // 是否启用
  priority: number; // 优先级（数字越小优先级越高）
  
  createdAt: Date;
  updatedAt: Date;
}

// 用户角色
export type UserRole = 'admin' | 'operator' | 'user';

// 用户信息
export interface User {
  id: string;
  username: string;
  password: string; // 加密后的密码
  role: UserRole;
  name: string;
  phone?: string;
  email?: string;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// 道闸状态
export type BarrierStatus = 'open' | 'closed' | 'maintenance';

// 道闸信息
export interface Barrier {
  id: string;
  name: string;
  location: 'entrance' | 'exit'; // 入口或出口
  status: BarrierStatus;
  ipAddress?: string; // IP地址（用于控制）
  lastActionAt?: Date; // 最后操作时间
  createdAt: Date;
  updatedAt: Date;
}

// 车牌识别结果
export interface PlateRecognitionResult {
  plateNumber: string; // 识别到的车牌号
  confidence: number; // 置信度（0-1）
  color?: string; // 车牌颜色
  vehicleColor?: string; // 车身颜色
  vehicleType?: string; // 车辆类型
  imageUrl?: string; // 图片URL
  timestamp: Date; // 识别时间
}

// 停车场统计信息
export interface ParkingStats {
  totalSpaces: number; // 总车位数
  availableSpaces: number; // 空闲车位数
  occupiedSpaces: number; // 已占用车位数
  reservedSpaces: number; // 预留车位数
  maintenanceSpaces: number; // 维护中车位数
  todayVehicles: number; // 今日入场车辆数
  todayRevenue: number; // 今日收入
  monthlyCardUsers: number; // 月卡用户数
}

// API响应格式
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// 分页请求参数
export interface PaginationParams {
  page: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// 分页响应格式
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// 停车场地图配置
export interface ParkingMapConfig {
  floors: number; // 楼层数
  zones: string[]; // 区域列表
  spacesPerZone: number; // 每个区域的车位数
  layout: {
    rows: number;
    cols: number;
  }; // 布局
}

// 系统配置
export interface SystemConfig {
  parkingName: string; // 停车场名称
  address: string; // 地址
  openTime: string; // 开放时间
  closeTime?: string; // 关闭时间（24小时营业则为空）
  contactPhone: string; // 联系电话
  baiduOcrApiKey?: string; // 百度OCR API Key
  baiduOcrSecretKey?: string; // 百度OCR Secret Key
  mapApiKey?: string; // 地图API Key
}
