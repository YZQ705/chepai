'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Link from 'next/link';
import {
  Car,
  ParkingSquare,
  DollarSign,
  Users,
  ArrowUp,
  ArrowDown,
  Camera,
  Settings,
  MapPin,
  Activity,
  Clock,
  TrendingUp,
  UserRound,
  Navigation,
  Layers,
} from 'lucide-react';
import ParkingMap from '@/components/ParkingMap';
import PlateRecognizer from '@/components/PlateRecognizer';
import BarrierControl from '@/components/BarrierControl';
import ParkingRecords from '@/components/ParkingRecords';
import ParkingNavigationMap from '@/components/ParkingNavigationMap';
import { ParkingSpace } from '@/types';

interface ParkingStats {
  totalSpaces: number;
  availableSpaces: number;
  occupiedSpaces: number;
  reservedSpaces: number;
  maintenanceSpaces: number;
  todayVehicles: number;
  todayRevenue: number;
  monthlyCardUsers: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<ParkingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [navSpaces, setNavSpaces] = useState<ParkingSpace[]>([]);
  const [navFloor, setNavFloor] = useState(1);
  const [targetSpaceId, setTargetSpaceId] = useState<string | undefined>();

  useEffect(() => {
    fetchStats();
    fetchNavSpaces();
    // 每30秒刷新一次统计数据
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchNavSpaces = async () => {
    try {
      const response = await fetch(`/api/parking/spaces?floor=${navFloor}`);
      const data = await response.json();
      if (data.success) {
        setNavSpaces(data.data);
      }
    } catch (error) {
      console.error('获取车位数据失败:', error);
    }
  };

  useEffect(() => {
    fetchNavSpaces();
  }, [navFloor]);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/parking/stats');
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('获取统计数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* 顶部导航 */}
      <header className="bg-black/20 backdrop-blur-lg border-b border-white/10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                <Car className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">智能停车场管理系统</h1>
                <p className="text-xs text-gray-400">Smart Parking Management System</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/user">
                <Button variant="outline" size="sm" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                  <UserRound className="w-4 h-4 mr-2" />
                  用户端
                </Button>
              </Link>
              <Badge variant="outline" className="bg-green-500/20 text-green-400 border-green-500/30">
                系统运行正常
              </Badge>
              <div className="text-right">
                <div className="text-sm text-gray-400">当前时间</div>
                <div className="text-white font-mono">
                  {new Date().toLocaleTimeString('zh-CN')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 主内容区 */}
      <main className="container mx-auto px-4 py-6">
        {/* 统计卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="总车位数"
            value={stats?.totalSpaces || 0}
            icon={<ParkingSquare className="w-5 h-5" />}
            color="from-blue-500 to-blue-600"
          />
          <StatCard
            title="空闲车位"
            value={stats?.availableSpaces || 0}
            icon={<ArrowUp className="w-5 h-5" />}
            color="from-green-500 to-green-600"
            trend="up"
          />
          <StatCard
            title="已占用"
            value={stats?.occupiedSpaces || 0}
            icon={<Car className="w-5 h-5" />}
            color="from-orange-500 to-orange-600"
            trend="down"
          />
          <StatCard
            title="今日收入"
            value={`¥${stats?.todayRevenue || 0}`}
            icon={<DollarSign className="w-5 h-5" />}
            color="from-purple-500 to-purple-600"
          />
        </div>

        {/* 次要统计 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="bg-white/5 backdrop-blur-lg border-white/10">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Activity className="w-8 h-8 text-cyan-400" />
                <div>
                  <div className="text-sm text-gray-400">今日入场</div>
                  <div className="text-2xl font-bold text-white">{stats?.todayVehicles || 0}</div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-white/5 backdrop-blur-lg border-white/10">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Users className="w-8 h-8 text-yellow-400" />
                <div>
                  <div className="text-sm text-gray-400">月卡用户</div>
                  <div className="text-2xl font-bold text-white">{stats?.monthlyCardUsers || 0}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-lg border-white/10">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <TrendingUp className="w-8 h-8 text-pink-400" />
                <div>
                  <div className="text-sm text-gray-400">占用率</div>
                  <div className="text-2xl font-bold text-white">
                    {stats ? Math.round((stats.occupiedSpaces / stats.totalSpaces) * 100) : 0}%
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 主要功能区 */}
        <Tabs defaultValue="map" className="space-y-4">
          <TabsList className="bg-white/5 backdrop-blur-lg border border-white/10">
            <TabsTrigger value="map" className="data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-400">
              <MapPin className="w-4 h-4 mr-2" />
              停车场地图
            </TabsTrigger>
            <TabsTrigger value="navigate" className="data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-400">
              <Navigation className="w-4 h-4 mr-2" />
              导航引导
            </TabsTrigger>
            <TabsTrigger value="recognize" className="data-[state=active]:bg-green-500/20 data-[state=active]:text-green-400">
              <Camera className="w-4 h-4 mr-2" />
              车牌识别
            </TabsTrigger>
            <TabsTrigger value="barriers" className="data-[state=active]:bg-purple-500/20 data-[state=active]:text-purple-400">
              <Settings className="w-4 h-4 mr-2" />
              道闸控制
            </TabsTrigger>
            <TabsTrigger value="records" className="data-[state=active]:bg-orange-500/20 data-[state=active]:text-orange-400">
              <Clock className="w-4 h-4 mr-2" />
              停车记录
            </TabsTrigger>
          </TabsList>

          <TabsContent value="map">
            <ParkingMap />
          </TabsContent>

          <TabsContent value="navigate" className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <Layers className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-400">楼层：</span>
              <div className="flex gap-1">
                {[1, 2].map((f) => (
                  <Button
                    key={f}
                    size="sm"
                    variant={navFloor === f ? 'default' : 'outline'}
                    onClick={() => setNavFloor(f)}
                    className={navFloor === f ? 'bg-cyan-600 hover:bg-cyan-700' : 'border-white/20 text-gray-400'}
                  >
                    {f}层
                  </Button>
                ))}
              </div>
            </div>
            <ParkingNavigationMap
              spaces={navSpaces}
              floor={navFloor}
              targetSpaceId={targetSpaceId}
              onNavigate={(spaceId) => setTargetSpaceId(spaceId)}
            />
          </TabsContent>

          <TabsContent value="recognize">
            <PlateRecognizer onRefresh={fetchStats} />
          </TabsContent>

          <TabsContent value="barriers">
            <BarrierControl />
          </TabsContent>

          <TabsContent value="records">
            <ParkingRecords />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

// 统计卡片组件
function StatCard({ 
  title, 
  value, 
  icon, 
  color, 
  trend 
}: { 
  title: string; 
  value: string | number; 
  icon: React.ReactNode; 
  color: string;
  trend?: 'up' | 'down';
}) {
  return (
    <Card className="bg-white/5 backdrop-blur-lg border-white/10 hover:bg-white/10 transition-all">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-400 mb-1">{title}</p>
            <p className="text-3xl font-bold text-white">{value}</p>
          </div>
          <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${color} flex items-center justify-center text-white`}>
            {icon}
          </div>
        </div>
        {trend && (
          <div className="mt-4 flex items-center gap-2">
            {trend === 'up' ? (
              <ArrowUp className="w-4 h-4 text-green-400" />
            ) : (
              <ArrowDown className="w-4 h-4 text-red-400" />
            )}
            <span className={`text-sm ${trend === 'up' ? 'text-green-400' : 'text-red-400'}`}>
              {trend === 'up' ? '充足' : '紧张'}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
