'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Settings, Lock, Unlock, Loader2, RefreshCw } from 'lucide-react';
import { Barrier } from '@/types';

export default function BarrierControl() {
  const [barriers, setBarriers] = useState<Barrier[]>([]);
  const [loading, setLoading] = useState(true);
  const [operating, setOperating] = useState<string | null>(null);

  useEffect(() => {
    fetchBarriers();
  }, []);

  const fetchBarriers = async () => {
    try {
      const response = await fetch('/api/barriers');
      const data = await response.json();
      if (data.success) {
        setBarriers(data.data);
      }
    } catch (error) {
      console.error('获取道闸信息失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleControl = async (barrierId: string, action: 'open' | 'closed') => {
    setOperating(barrierId);
    
    try {
      const response = await fetch('/api/barriers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ barrierId, action }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        // 更新道闸状态
        setBarriers(prev => 
          prev.map(b => 
            b.id === barrierId ? { ...b, status: action } : b
          )
        );
      }
    } catch (error) {
      console.error('控制道闸失败:', error);
    } finally {
      setOperating(null);
    }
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

  const entranceBarriers = barriers.filter(b => b.location === 'entrance');
  const exitBarriers = barriers.filter(b => b.location === 'exit');

  return (
    <div className="space-y-6">
      {/* 入口道闸 */}
      <Card className="bg-white/5 backdrop-blur-lg border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <Settings className="w-5 h-5" />
              入口道闸
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchBarriers}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {entranceBarriers.map((barrier) => (
              <BarrierCard
                key={barrier.id}
                barrier={barrier}
                onControl={handleControl}
                operating={operating === barrier.id}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 出口道闸 */}
      <Card className="bg-white/5 backdrop-blur-lg border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Settings className="w-5 h-5" />
            出口道闸
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exitBarriers.map((barrier) => (
              <BarrierCard
                key={barrier.id}
                barrier={barrier}
                onControl={handleControl}
                operating={operating === barrier.id}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 快速操作 */}
      <Card className="bg-white/5 backdrop-blur-lg border-white/10">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                entranceBarriers.forEach(b => handleControl(b.id, 'open'));
              }}
              className="bg-green-500 hover:bg-green-600"
            >
              <Unlock className="w-4 h-4 mr-2" />
              全开入口
            </Button>
            <Button
              onClick={() => {
                exitBarriers.forEach(b => handleControl(b.id, 'open'));
              }}
              className="bg-blue-500 hover:bg-blue-600"
            >
              <Unlock className="w-4 h-4 mr-2" />
              全开出口
            </Button>
            <Button
              onClick={() => {
                barriers.forEach(b => handleControl(b.id, 'closed'));
              }}
              variant="outline"
              className="bg-red-500/10 border-red-500/30 text-red-400 hover:bg-red-500/20"
            >
              <Lock className="w-4 h-4 mr-2" />
              全部关闭
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// 道闸卡片组件
function BarrierCard({ 
  barrier, 
  onControl, 
  operating 
}: { 
  barrier: Barrier; 
  onControl: (id: string, action: 'open' | 'closed') => void;
  operating: boolean;
}) {
  const isOpen = barrier.status === 'open';
  
  return (
    <div className={`p-4 rounded-lg border ${isOpen ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-white font-semibold">{barrier.name}</div>
          <div className="text-sm text-gray-400">{barrier.ipAddress}</div>
        </div>
        <Badge className={`${isOpen ? 'bg-green-500' : 'bg-red-500'} text-white`}>
          {isOpen ? '已开启' : '已关闭'}
        </Badge>
      </div>
      
      <div className="flex gap-2">
        <Button
          onClick={() => onControl(barrier.id, 'open')}
          disabled={operating || isOpen}
          className={`flex-1 ${isOpen ? 'bg-gray-500/50' : 'bg-green-500 hover:bg-green-600'}`}
          size="sm"
        >
          {operating ? (
            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
          ) : (
            <Unlock className="w-4 h-4 mr-1" />
          )}
          开启
        </Button>
        <Button
          onClick={() => onControl(barrier.id, 'closed')}
          disabled={operating || !isOpen}
          className={`flex-1 ${!isOpen ? 'bg-gray-500/50' : 'bg-red-500 hover:bg-red-600'}`}
          size="sm"
        >
          {operating ? (
            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
          ) : (
            <Lock className="w-4 h-4 mr-1" />
          )}
          关闭
        </Button>
      </div>
    </div>
  );
}
