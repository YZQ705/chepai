'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Car,
  MapPin,
  Search,
  Clock,
  DollarSign,
  Navigation,
  Phone,
  Info,
  ChevronRight,
  Settings,
  Layers,
} from 'lucide-react';
import ParkingNavigationMap from '@/components/ParkingNavigationMap';
import { ParkingSpace } from '@/types';

interface ParkingStats {
  totalSpaces: number;
  availableSpaces: number;
  occupiedSpaces: number;
}

export default function UserPage() {
  const [stats, setStats] = useState<ParkingStats | null>(null);
  const [plateNumber, setPlateNumber] = useState('');
  const [searching, setSearching] = useState(false);
  const [parkingInfo, setParkingInfo] = useState<{
    found: boolean;
    space?: string;
    spaceId?: string;
    entryTime?: string;
    fee?: number;
    message?: string;
  } | null>(null);
  const [spaces, setSpaces] = useState<ParkingSpace[]>([]);
  const [floor, setFloor] = useState(1);
  const [activeTab, setActiveTab] = useState('query');
  const [targetSpaceId, setTargetSpaceId] = useState<string | undefined>();

  useEffect(() => {
    fetchStats();
    fetchSpaces();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/parking/stats');
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('获取数据失败:', error);
    }
  };

  const fetchSpaces = async () => {
    try {
      const response = await fetch(`/api/parking/spaces?floor=${floor}`);
      const data = await response.json();
      if (data.success) {
        setSpaces(data.data);
      }
    } catch (error) {
      console.error('获取车位数据失败:', error);
    }
  };

  useEffect(() => {
    fetchSpaces();
  }, [floor]);

  const handleSearchParking = async () => {
    if (!plateNumber) return;
    
    setSearching(true);
    setParkingInfo(null);

    try {
      const response = await fetch(`/api/parking/records?plateNumber=${plateNumber}&status=active`);
      const data = await response.json();

      if (data.success && data.data.data.length > 0) {
        const record = data.data.data[0];
        setParkingInfo({
          found: true,
          space: record.spaceNumber,
          spaceId: record.spaceId,
          entryTime: new Date(record.entryTime).toLocaleString('zh-CN'),
          fee: record.fee,
        });
      } else {
        setParkingInfo({
          found: false,
          message: '未找到该车辆的停车记录',
        });
      }
    } catch (error) {
      setParkingInfo({
        found: false,
        message: '查询失败，请重试',
      });
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50">
      {/* 顶部横幅 */}
      <div className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">智能停车场</h1>
              <p className="text-blue-100">Smart Parking System</p>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/">
                <Button variant="outline" size="sm" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                  <Settings className="w-4 h-4 mr-2" />
                  管理端
                </Button>
              </Link>
              <div className="text-right">
                <div className="text-sm text-blue-100">营业时间</div>
                <div className="text-lg font-semibold">24小时</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 主内容 */}
      <main className="container mx-auto px-4 py-6 -mt-6">
        {/* 实时状态卡片 */}
        <Card className="shadow-lg mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-3xl font-bold text-blue-600">{stats?.totalSpaces || 0}</div>
                <div className="text-sm text-gray-500">总车位</div>
              </div>
              <div className="border-x border-gray-200">
                <div className="text-3xl font-bold text-green-600">{stats?.availableSpaces || 0}</div>
                <div className="text-sm text-gray-500">空闲车位</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-orange-600">{stats?.occupiedSpaces || 0}</div>
                <div className="text-sm text-gray-500">已占用</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 功能区 */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-3 bg-white shadow">
            <TabsTrigger value="query" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white">
              <Search className="w-4 h-4 mr-2" />
              车位查询
            </TabsTrigger>
            <TabsTrigger value="guide" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white">
              <Navigation className="w-4 h-4 mr-2" />
              停车引导
            </TabsTrigger>
            <TabsTrigger value="info" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white">
              <Info className="w-4 h-4 mr-2" />
              停车信息
            </TabsTrigger>
          </TabsList>

          {/* 车位查询 */}
          <TabsContent value="query">
            <Card className="shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Search className="w-5 h-5 text-blue-600" />
                  我的停车位
                </CardTitle>
                <CardDescription>
                  输入车牌号查询您的停车信息
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                    placeholder="请输入车牌号（如：京A12345）"
                    className="text-lg"
                    onKeyDown={(e) => e.key === 'Enter' && handleSearchParking()}
                  />
                  <Button
                    onClick={handleSearchParking}
                    disabled={searching || !plateNumber}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {searching ? '查询中...' : '查询'}
                  </Button>
                </div>

                {parkingInfo && (
                  <div className={`p-4 rounded-lg ${parkingInfo.found ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'}`}>
                    {parkingInfo.found ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-green-700 font-semibold">
                          <Car className="w-5 h-5" />
                          已找到您的车辆
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-gray-500">车位编号：</span>
                            <span className="font-semibold ml-1">{parkingInfo.space}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">入场时间：</span>
                            <span className="ml-1">{parkingInfo.entryTime}</span>
                          </div>
                        </div>
                        {parkingInfo.fee !== undefined && (
                          <div className="flex items-center gap-2 text-lg">
                            <span className="text-gray-500">当前费用：</span>
                            <span className="font-bold text-orange-600">¥{parkingInfo.fee}</span>
                          </div>
                        )}
                        {parkingInfo.spaceId && (
                          <Button
                            className="mt-2 w-full bg-blue-600 hover:bg-blue-700"
                            onClick={() => {
                              setTargetSpaceId(parkingInfo.spaceId);
                              setActiveTab('guide');
                            }}
                          >
                            <Navigation className="w-4 h-4 mr-2" />
                            导航到我的车位
                          </Button>
                        )}
                      </div>
                    ) : (
                      <div className="text-gray-600">
                        {parkingInfo.message}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* 停车引导 */}
          <TabsContent value="guide" className="space-y-4">
            {/* 楼层切换 */}
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-600">楼层：</span>
              <div className="flex gap-1">
                {[1, 2].map((f) => (
                  <Button
                    key={f}
                    size="sm"
                    variant={floor === f ? 'default' : 'outline'}
                    onClick={() => setFloor(f)}
                    className={floor === f ? 'bg-blue-600 hover:bg-blue-700' : ''}
                  >
                    {f}层
                  </Button>
                ))}
              </div>
            </div>

            {/* 导航地图 */}
            <ParkingNavigationMap
              spaces={spaces}
              floor={floor}
              targetSpaceId={targetSpaceId}
              onNavigate={(spaceId) => {
                setTargetSpaceId(spaceId);
              }}
            />

            {/* 从查询结果导航 */}
            {parkingInfo?.found && parkingInfo.spaceId && (
              <Card className="shadow border-green-200 bg-green-50">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm text-green-700 font-medium">
                        已找到您的车辆：{plateNumber}
                      </div>
                      <div className="text-lg font-bold text-green-800">
                        车位 {parkingInfo.space}
                      </div>
                    </div>
                    <Button
                      className="bg-green-600 hover:bg-green-700"
                      onClick={() => {
                        setTargetSpaceId(parkingInfo.spaceId);
                        setActiveTab('guide');
                      }}
                    >
                      <Navigation className="w-4 h-4 mr-2" />
                      导航过去
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* 停车信息 */}
          <TabsContent value="info">
            <div className="space-y-4">
              {/* 收费标准 */}
              <Card className="shadow">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-blue-600" />
                    收费标准
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b">
                    <span>小型车（首小时）</span>
                    <span className="font-semibold text-blue-600">¥5.00</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span>小型车（后续每小时）</span>
                    <span className="font-semibold text-blue-600">¥3.00</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span>大型车（首小时）</span>
                    <span className="font-semibold text-blue-600">¥8.00</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span>每日封顶</span>
                    <span className="font-semibold text-blue-600">¥50.00</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span>免费时长</span>
                    <Badge className="bg-green-500">15分钟</Badge>
                  </div>
                  <div className="mt-4 p-3 bg-yellow-50 rounded-lg text-sm text-yellow-800">
                    <Info className="w-4 h-4 inline mr-1" />
                    夜间 22:00-06:00 享8折优惠
                  </div>
                </CardContent>
              </Card>

              {/* 联系方式 */}
              <Card className="shadow">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Phone className="w-5 h-5 text-blue-600" />
                    联系我们
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <Phone className="w-5 h-5 text-gray-400" />
                    <div>
                      <div className="text-sm text-gray-500">服务热线</div>
                      <div className="font-semibold">400-123-4567</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <Clock className="w-5 h-5 text-gray-400" />
                    <div>
                      <div className="text-sm text-gray-500">营业时间</div>
                      <div className="font-semibold">24小时营业</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <MapPin className="w-5 h-5 text-gray-400" />
                    <div>
                      <div className="text-sm text-gray-500">地址</div>
                      <div className="font-semibold">北京市朝阳区XX路XX号</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* 温馨提示 */}
              <Card className="shadow bg-blue-50 border-blue-200">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-blue-800">
                      <div className="font-semibold mb-2">温馨提示</div>
                      <ul className="space-y-1">
                        <li>• 请保管好停车凭证，出场时需出示</li>
                        <li>• 月卡用户请提前续费，避免影响使用</li>
                        <li>• 如有问题请联系工作人员</li>
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* 快捷入口 */}
        <div className="grid grid-cols-2 gap-4 mt-6">
          <Card className="shadow hover:shadow-lg transition-shadow cursor-pointer">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                <Car className="w-6 h-6 text-green-600" />
              </div>
              <div className="flex-1">
                <div className="font-semibold">快速入场</div>
                <div className="text-sm text-gray-500">自动识别车牌</div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </CardContent>
          </Card>
          <Card className="shadow hover:shadow-lg transition-shadow cursor-pointer">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-orange-600" />
              </div>
              <div className="flex-1">
                <div className="font-semibold">快速缴费</div>
                <div className="text-sm text-gray-500">扫码支付</div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </CardContent>
          </Card>
        </div>
      </main>

      {/* 底部 */}
      <footer className="bg-gray-50 border-t mt-8">
        <div className="container mx-auto px-4 py-4 text-center text-sm text-gray-500">
          © 2024 智能停车场管理系统 | 技术支持
        </div>
      </footer>
    </div>
  );
}
