'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ParkingSpace } from '@/types';
import { MapPin, Car, Wrench, Ban } from 'lucide-react';

interface Props {
  onSelectSpace?: (space: ParkingSpace) => void;
}

export default function ParkingMap({ onSelectSpace }: Props) {
  const [spaces, setSpaces] = useState<ParkingSpace[]>([]);
  const [selectedFloor, setSelectedFloor] = useState<string>('1');
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSpaces();
  }, [selectedFloor, selectedZone]);

  const fetchSpaces = async () => {
    try {
      const params = new URLSearchParams();
      params.append('floor', selectedFloor);
      if (selectedZone !== 'all') {
        params.append('zone', selectedZone);
      }

      const response = await fetch(`/api/parking/spaces?${params}`);
      const data = await response.json();
      if (data.success) {
        setSpaces(data.data);
      }
    } catch (error) {
      console.error('获取停车位失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-500 hover:bg-green-400';
      case 'occupied':
        return 'bg-red-500 hover:bg-red-400';
      case 'reserved':
        return 'bg-yellow-500 hover:bg-yellow-400';
      case 'maintenance':
        return 'bg-gray-500 hover:bg-gray-400';
      default:
        return 'bg-gray-400';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'vip':
        return '⭐';
      case 'large':
        return '🚛';
      case 'disabled':
        return '♿';
      default:
        return '';
    }
  };

  const groupedSpaces = spaces.reduce((acc, space) => {
    if (!acc[space.zone]) {
      acc[space.zone] = [];
    }
    acc[space.zone].push(space);
    return acc;
  }, {} as Record<string, ParkingSpace[]>);

  const stats = {
    available: spaces.filter(s => s.status === 'available').length,
    occupied: spaces.filter(s => s.status === 'occupied').length,
    reserved: spaces.filter(s => s.status === 'reserved').length,
    maintenance: spaces.filter(s => s.status === 'maintenance').length,
  };

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-lg border-white/10">
        <CardContent className="p-6">
          <div className="text-center text-white">加载中...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* 图例和筛选 */}
      <Card className="bg-white/5 backdrop-blur-lg border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              停车场地图
            </CardTitle>
            <div className="flex gap-2">
              <Select value={selectedFloor} onValueChange={setSelectedFloor}>
                <SelectTrigger className="w-24 bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1层</SelectItem>
                  <SelectItem value="2">2层</SelectItem>
                </SelectContent>
              </Select>
              <Select value={selectedZone} onValueChange={setSelectedZone}>
                <SelectTrigger className="w-24 bg-white/10 border-white/20 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部区域</SelectItem>
                  <SelectItem value="A">A区</SelectItem>
                  <SelectItem value="B">B区</SelectItem>
                  <SelectItem value="C">C区</SelectItem>
                  <SelectItem value="D">D区</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 mb-6">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-green-500"></div>
              <span className="text-sm text-gray-300">空闲 ({stats.available})</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-red-500"></div>
              <span className="text-sm text-gray-300">已占用 ({stats.occupied})</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-yellow-500"></div>
              <span className="text-sm text-gray-300">预留 ({stats.reserved})</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-gray-500"></div>
              <span className="text-sm text-gray-300">维护中 ({stats.maintenance})</span>
            </div>
            <div className="flex items-center gap-2 ml-4">
              <span className="text-sm text-gray-300">⭐ VIP车位</span>
              <span className="text-sm text-gray-300">🚛 大型车位</span>
              <span className="text-sm text-gray-300">♿ 无障碍车位</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 停车场地图 */}
      <Card className="bg-white/5 backdrop-blur-lg border-white/10">
        <CardContent className="p-6">
          <div className="space-y-6">
            {Object.entries(groupedSpaces).map(([zone, zoneSpaces]) => (
              <div key={zone} className="space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                    {zone}区
                  </Badge>
                  <span className="text-sm text-gray-400">
                    {zoneSpaces.filter(s => s.status === 'available').length}/{zoneSpaces.length} 空闲
                  </span>
                </div>
                <div className="grid grid-cols-5 md:grid-cols-10 gap-2">
                  {zoneSpaces.map((space) => (
                    <button
                      key={space.id}
                      onClick={() => onSelectSpace?.(space)}
                      className={`
                        relative p-2 rounded-lg text-center text-xs font-mono
                        ${getStatusColor(space.status)}
                        transition-all duration-200
                        ${space.status === 'available' ? 'cursor-pointer' : 'cursor-default'}
                      `}
                      title={`${space.spaceNumber} - ${space.type === 'standard' ? '标准车位' : space.type === 'vip' ? 'VIP车位' : space.type === 'large' ? '大型车位' : '无障碍车位'} - ¥${space.hourlyRate}/小时`}
                    >
                      <span className="text-white font-semibold">{space.spaceNumber.slice(-2)}</span>
                      {getTypeIcon(space.type) && (
                        <span className="absolute -top-1 -right-1 text-xs">
                          {getTypeIcon(space.type)}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 快速操作 */}
      <Card className="bg-white/5 backdrop-blur-lg border-white/10">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="bg-green-500/10 border-green-500/30 text-green-400 hover:bg-green-500/20"
              onClick={() => {
                const availableSpaces = spaces.filter(s => s.status === 'available');
                if (availableSpaces.length > 0) {
                  onSelectSpace?.(availableSpaces[0]);
                }
              }}
            >
              <Car className="w-4 h-4 mr-2" />
              快速入场
            </Button>
            <Button
              variant="outline"
              className="bg-orange-500/10 border-orange-500/30 text-orange-400 hover:bg-orange-500/20"
            >
              <Ban className="w-4 h-4 mr-2" />
              预留车位
            </Button>
            <Button
              variant="outline"
              className="bg-gray-500/10 border-gray-500/30 text-gray-400 hover:bg-gray-500/20"
            >
              <Wrench className="w-4 h-4 mr-2" />
              维护模式
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
