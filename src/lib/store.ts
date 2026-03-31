// 模拟数据存储 - 智能停车场管理系统
import {
  Vehicle,
  ParkingSpace,
  ParkingRecord,
  PricingRule,
  User,
  Barrier,
  ParkingSpaceStatus,
  ParkingSpaceType,
} from '@/types';

// 生成唯一ID
export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// 初始化停车位数据
const initializeParkingSpaces = (): ParkingSpace[] => {
  const spaces: ParkingSpace[] = [];
  const zones = ['A', 'B', 'C', 'D'];
  const floors = [1, 2];
  const spacesPerZone = 20;
  
  floors.forEach((floor) => {
    zones.forEach((zone) => {
      for (let i = 1; i <= spacesPerZone; i++) {
        const spaceNumber = `${floor}${zone}${String(i).padStart(2, '0')}`;
        let type: ParkingSpaceType = 'standard';
        let hourlyRate = 5;
        
        // VIP车位
        if (i <= 5) {
          type = 'vip';
          hourlyRate = 10;
        }
        // 大型车位
        else if (i <= 10 && zone === 'A') {
          type = 'large';
          hourlyRate = 8;
        }
        // 残疾人车位
        else if (i === 11 && zone === 'A') {
          type = 'disabled';
          hourlyRate = 3;
        }
        
        // 随机分配一些已占用的车位
        const isOccupied = Math.random() < 0.6; // 60%的概率被占用
        
        spaces.push({
          id: generateId(),
          spaceNumber,
          floor,
          zone,
          type,
          status: isOccupied ? 'occupied' : 'available',
          hourlyRate,
          coordinates: {
            x: zones.indexOf(zone) * 150 + (i % 5) * 30,
            y: (floor - 1) * 200 + Math.floor(i / 5) * 30,
          },
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    });
  });
  
  return spaces;
};

// 初始化计费规则
const initializePricingRules = (): PricingRule[] => {
  return [
    {
      id: generateId(),
      name: '标准计费',
      type: 'standard',
      description: '正常时段收费标准',
      firstHourRate: 5,
      additionalHourRate: 3,
      dailyMaxRate: 50,
      freeMinutes: 15,
      applicableVehicleTypes: ['sedan', 'suv'],
      isActive: true,
      priority: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: generateId(),
      name: '夜间优惠',
      type: 'night',
      description: '夜间22:00-06:00优惠计费',
      startTime: '22:00',
      endTime: '06:00',
      firstHourRate: 3,
      additionalHourRate: 2,
      dailyMaxRate: 30,
      freeMinutes: 15,
      applicableVehicleTypes: ['sedan', 'suv', 'truck'],
      isActive: true,
      priority: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: generateId(),
      name: '周末特价',
      type: 'weekend',
      description: '周六日优惠',
      firstHourRate: 4,
      additionalHourRate: 2,
      dailyMaxRate: 40,
      freeMinutes: 30,
      applicableVehicleTypes: ['sedan', 'suv'],
      isActive: true,
      priority: 2,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: generateId(),
      name: '大型车辆计费',
      type: 'standard',
      description: '卡车、大型SUV收费标准',
      firstHourRate: 8,
      additionalHourRate: 5,
      dailyMaxRate: 80,
      freeMinutes: 15,
      applicableVehicleTypes: ['truck'],
      isActive: true,
      priority: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: generateId(),
      name: '月卡用户',
      type: 'monthly',
      description: '月卡用户免费停车',
      firstHourRate: 0,
      additionalHourRate: 0,
      dailyMaxRate: 0,
      freeMinutes: 0,
      applicableVehicleTypes: ['sedan', 'suv', 'truck', 'motorcycle'],
      isActive: true,
      priority: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];
};

// 初始化道闸
const initializeBarriers = (): Barrier[] => {
  return [
    {
      id: generateId(),
      name: '1号入口道闸',
      location: 'entrance',
      status: 'closed',
      ipAddress: '192.168.1.101',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: generateId(),
      name: '2号入口道闸',
      location: 'entrance',
      status: 'closed',
      ipAddress: '192.168.1.102',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: generateId(),
      name: '1号出口道闸',
      location: 'exit',
      status: 'closed',
      ipAddress: '192.168.1.201',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: generateId(),
      name: '2号出口道闸',
      location: 'exit',
      status: 'closed',
      ipAddress: '192.168.1.202',
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];
};

// 初始化管理员用户
const initializeUsers = (): User[] => {
  return [
    {
      id: generateId(),
      username: 'admin',
      password: 'admin123', // 实际应用中应该加密
      role: 'admin',
      name: '系统管理员',
      phone: '13800138000',
      email: 'admin@parking.com',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: generateId(),
      username: 'operator',
      password: 'operator123',
      role: 'operator',
      name: '操作员',
      phone: '13900139000',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];
};

// 初始化一些车辆数据
const initializeVehicles = (): Vehicle[] => {
  return [
    {
      id: generateId(),
      plateNumber: '京A12345',
      vehicleType: 'sedan',
      color: '黑色',
      brand: '大众',
      ownerName: '张三',
      ownerPhone: '13800000001',
      isMonthly: true,
      monthlyExpiry: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30天后
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: generateId(),
      plateNumber: '京B88888',
      vehicleType: 'suv',
      color: '白色',
      brand: '宝马',
      ownerName: '李四',
      ownerPhone: '13800000002',
      isMonthly: true,
      monthlyExpiry: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: generateId(),
      plateNumber: '京C66666',
      vehicleType: 'sedan',
      color: '红色',
      brand: '特斯拉',
      ownerName: '王五',
      ownerPhone: '13800000003',
      isMonthly: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];
};

// 数据存储类
class DataStore {
  private vehicles: Vehicle[] = [];
  private parkingSpaces: ParkingSpace[] = [];
  private parkingRecords: ParkingRecord[] = [];
  private pricingRules: PricingRule[] = [];
  private users: User[] = [];
  private barriers: Barrier[] = [];

  constructor() {
    // 初始化数据
    this.parkingSpaces = initializeParkingSpaces();
    this.pricingRules = initializePricingRules();
    this.barriers = initializeBarriers();
    this.users = initializeUsers();
    this.vehicles = initializeVehicles();
    
    // 创建一些模拟的停车记录
    this.initializeParkingRecords();
  }

  private initializeParkingRecords() {
    // 找到一些已占用的车位，创建对应的停车记录
    const occupiedSpaces = this.parkingSpaces.filter(s => s.status === 'occupied');
    const sampleVehicles = this.vehicles;
    
    occupiedSpaces.slice(0, Math.min(10, occupiedSpaces.length)).forEach((space, index) => {
      const vehicle = sampleVehicles[index % sampleVehicles.length];
      const entryTime = new Date(Date.now() - Math.random() * 8 * 60 * 60 * 1000); // 0-8小时前
      
      const record: ParkingRecord = {
        id: generateId(),
        vehicleId: vehicle.id,
        plateNumber: vehicle.plateNumber,
        spaceId: space.id,
        spaceNumber: space.spaceNumber,
        entryTime,
        status: 'active',
        paymentStatus: 'unpaid',
        createdAt: entryTime,
        updatedAt: entryTime,
      };
      
      this.parkingRecords.push(record);
      space.currentVehicleId = vehicle.id;
    });
  }

  // 车辆相关方法
  getVehicles(): Vehicle[] {
    return this.vehicles;
  }

  getVehicleById(id: string): Vehicle | undefined {
    return this.vehicles.find(v => v.id === id);
  }

  getVehicleByPlateNumber(plateNumber: string): Vehicle | undefined {
    return this.vehicles.find(v => v.plateNumber === plateNumber);
  }

  addVehicle(vehicle: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>): Vehicle {
    const newVehicle: Vehicle = {
      ...vehicle,
      id: generateId(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.vehicles.push(newVehicle);
    return newVehicle;
  }

  updateVehicle(id: string, updates: Partial<Vehicle>): Vehicle | undefined {
    const index = this.vehicles.findIndex(v => v.id === id);
    if (index === -1) return undefined;
    
    this.vehicles[index] = {
      ...this.vehicles[index],
      ...updates,
      updatedAt: new Date(),
    };
    return this.vehicles[index];
  }

  // 停车位相关方法
  getParkingSpaces(): ParkingSpace[] {
    return this.parkingSpaces;
  }

  getParkingSpaceById(id: string): ParkingSpace | undefined {
    return this.parkingSpaces.find(s => s.id === id);
  }

  getParkingSpacesByStatus(status: ParkingSpaceStatus): ParkingSpace[] {
    return this.parkingSpaces.filter(s => s.status === status);
  }

  updateParkingSpace(id: string, updates: Partial<ParkingSpace>): ParkingSpace | undefined {
    const index = this.parkingSpaces.findIndex(s => s.id === id);
    if (index === -1) return undefined;
    
    this.parkingSpaces[index] = {
      ...this.parkingSpaces[index],
      ...updates,
      updatedAt: new Date(),
    };
    return this.parkingSpaces[index];
  }

  // 停车记录相关方法
  getParkingRecords(): ParkingRecord[] {
    return this.parkingRecords;
  }

  getParkingRecordById(id: string): ParkingRecord | undefined {
    return this.parkingRecords.find(r => r.id === id);
  }

  getActiveParkingRecordByPlate(plateNumber: string): ParkingRecord | undefined {
    return this.parkingRecords.find(
      r => r.plateNumber === plateNumber && r.status === 'active'
    );
  }

  addParkingRecord(record: Omit<ParkingRecord, 'id' | 'createdAt' | 'updatedAt'>): ParkingRecord {
    const newRecord: ParkingRecord = {
      ...record,
      id: generateId(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.parkingRecords.push(newRecord);
    return newRecord;
  }

  updateParkingRecord(id: string, updates: Partial<ParkingRecord>): ParkingRecord | undefined {
    const index = this.parkingRecords.findIndex(r => r.id === id);
    if (index === -1) return undefined;
    
    this.parkingRecords[index] = {
      ...this.parkingRecords[index],
      ...updates,
      updatedAt: new Date(),
    };
    return this.parkingRecords[index];
  }

  // 计费规则相关方法
  getPricingRules(): PricingRule[] {
    return this.pricingRules;
  }

  getPricingRuleById(id: string): PricingRule | undefined {
    return this.pricingRules.find(r => r.id === id);
  }

  updatePricingRule(id: string, updates: Partial<PricingRule>): PricingRule | undefined {
    const index = this.pricingRules.findIndex(r => r.id === id);
    if (index === -1) return undefined;
    
    this.pricingRules[index] = {
      ...this.pricingRules[index],
      ...updates,
      updatedAt: new Date(),
    };
    return this.pricingRules[index];
  }

  // 用户相关方法
  getUsers(): User[] {
    return this.users;
  }

  getUserById(id: string): User | undefined {
    return this.users.find(u => u.id === id);
  }

  getUserByUsername(username: string): User | undefined {
    return this.users.find(u => u.username === username);
  }

  validateUser(username: string, password: string): User | undefined {
    return this.users.find(
      u => u.username === username && u.password === password && u.isActive
    );
  }

  // 道闸相关方法
  getBarriers(): Barrier[] {
    return this.barriers;
  }

  getBarrierById(id: string): Barrier | undefined {
    return this.barriers.find(b => b.id === id);
  }

  updateBarrier(id: string, updates: Partial<Barrier>): Barrier | undefined {
    const index = this.barriers.findIndex(b => b.id === id);
    if (index === -1) return undefined;
    
    this.barriers[index] = {
      ...this.barriers[index],
      ...updates,
      updatedAt: new Date(),
    };
    return this.barriers[index];
  }

  // 统计相关方法
  getStats() {
    const totalSpaces = this.parkingSpaces.length;
    const availableSpaces = this.parkingSpaces.filter(s => s.status === 'available').length;
    const occupiedSpaces = this.parkingSpaces.filter(s => s.status === 'occupied').length;
    const reservedSpaces = this.parkingSpaces.filter(s => s.status === 'reserved').length;
    const maintenanceSpaces = this.parkingSpaces.filter(s => s.status === 'maintenance').length;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayRecords = this.parkingRecords.filter(
      r => r.createdAt >= today
    );
    
    const todayRevenue = todayRecords
      .filter(r => r.paymentStatus === 'paid')
      .reduce((sum, r) => sum + (r.fee || 0), 0);
    
    const monthlyCardUsers = this.vehicles.filter(v => 
      v.isMonthly && v.monthlyExpiry && new Date(v.monthlyExpiry) > new Date()
    ).length;

    return {
      totalSpaces,
      availableSpaces,
      occupiedSpaces,
      reservedSpaces,
      maintenanceSpaces,
      todayVehicles: todayRecords.length,
      todayRevenue,
      monthlyCardUsers,
    };
  }
}

// 导出单例实例
export const dataStore = new DataStore();
