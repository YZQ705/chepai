'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ParkingSpace } from '@/types';
import { buildNavGraph, findPath, LAYOUT, NavResult } from '@/lib/navigation';
import { Navigation, MapPin, Footprints, ArrowRight, RotateCcw, ChevronRight, LocateFixed } from 'lucide-react';

interface Props {
  targetSpaceNumber?: string | null;
  onNavigationStarted?: () => void;
}

export default function ParkingNavigation({ targetSpaceNumber, onNavigationStarted }: Props) {
  const [spaces, setSpaces] = useState<ParkingSpace[]>([]);
  const [selectedFloor, setSelectedFloor] = useState<string>('1');
  const [startPoint, setStartPoint] = useState<string>('entrance-1-f1');
  const [endPoint, setEndPoint] = useState<string>('');
  const [navResult, setNavResult] = useState<NavResult | null>(null);
  const [animProgress, setAnimProgress] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const floor = parseInt(selectedFloor);
  const navGraph = useMemo(() => buildNavGraph(floor), [floor]);

  useEffect(() => {
    fetchSpaces();
  }, [selectedFloor]);

  // 当外部传入目标车位号时，自动设置楼层、目标并开始导航
  useEffect(() => {
    if (!targetSpaceNumber) return;
    const spaceNodeId = `space-${targetSpaceNumber}`;
    // 从车位号解析楼层，如 "1A05" → 1，"2C12" → 2
    const floorNum = parseInt(targetSpaceNumber.charAt(0));
    if (!isNaN(floorNum)) {
      setSelectedFloor(String(floorNum));
    }
    setEndPoint(spaceNodeId);
    // 延迟一帧确保 floor 和 graph 已更新后再导航
    setTimeout(() => {
      setNavResult(null);
      setAnimProgress(0);
      setCurrentStep(0);
      // 使用最新的 floor 来 build graph
      const graph = buildNavGraph(floorNum);
      const result = findPath(graph, startPoint, spaceNodeId);
      if (result) {
        setNavResult(result);
        setIsAnimating(true);
      }
      onNavigationStarted?.();
    }, 100);
  }, [targetSpaceNumber]);

  // 动画效果
  useEffect(() => {
    if (!isAnimating || !navResult) return;
    const timer = setInterval(() => {
      setAnimProgress(prev => {
        if (prev >= 100) {
          clearInterval(timer);
          setIsAnimating(false);
          return 100;
        }
        return prev + 2;
      });
    }, 50);
    return () => clearInterval(timer);
  }, [isAnimating, navResult]);

  const fetchSpaces = async () => {
    try {
      const params = new URLSearchParams();
      params.append('floor', selectedFloor);
      const response = await fetch(`/api/parking/spaces?${params}`);
      const data = await response.json();
      if (data.success) {
        setSpaces(data.data);
      }
    } catch (error) {
      console.error('获取停车位失败:', error);
    }
  };

  const availableSpaces = useMemo(
    () => spaces.filter(s => s.status === 'available'),
    [spaces]
  );

  // 车位状态映射
  const spaceStatusMap = useMemo(() => {
    const map: Record<string, string> = {};
    spaces.forEach(s => {
      map[s.spaceNumber] = s.status;
    });
    return map;
  }, [spaces]);

  const handleNavigate = useCallback(() => {
    if (!endPoint) return;
    const result = findPath(navGraph, startPoint, endPoint);
    setNavResult(result);
    setAnimProgress(0);
    setCurrentStep(0);
    setIsAnimating(true);
  }, [navGraph, startPoint, endPoint]);

  const handleReset = useCallback(() => {
    setNavResult(null);
    setAnimProgress(0);
    setCurrentStep(0);
    setIsAnimating(false);
  }, []);

  // 获取路径点 SVG polyline
  const pathPoints = useMemo(() => {
    if (!navResult) return '';
    return navResult.path
      .map(nodeId => {
        const node = navGraph.nodes[nodeId];
        return node ? `${node.x},${node.y}` : '';
      })
      .filter(Boolean)
      .join(' ');
  }, [navResult, navGraph]);

  // 动画路径（根据进度截断）
  const animatedPathPoints = useMemo(() => {
    if (!navResult || animProgress >= 100) return pathPoints;
    const totalLen = navResult.path.length;
    const visibleLen = Math.ceil(totalLen * animProgress / 100);
    return navResult.path
      .slice(0, visibleLen)
      .map(nodeId => {
        const node = navGraph.nodes[nodeId];
        return node ? `${node.x},${node.y}` : '';
      })
      .filter(Boolean)
      .join(' ');
  }, [navResult, navGraph, animProgress, pathPoints]);

  // 推荐最近空闲车位
  const recommendedSpace = useMemo(() => {
    if (availableSpaces.length === 0) return null;
    // 从入口1出发，找最近的车位
    const results = availableSpaces
      .map(space => {
        const result = findPath(navGraph, 'entrance-1-f1', `space-${space.spaceNumber}`);
        return { space, distance: result?.totalDistance ?? Infinity };
      })
      .sort((a, b) => a.distance - b.distance);
    return results[0]?.space || null;
  }, [availableSpaces, navGraph]);

  const renderFloorMap = () => {
    const floorOffset = (floor - 1) * LAYOUT.FLOOR_2_OFFSET;
    const zones = ['A', 'B', 'C', 'D'];

    return (
      <g transform={`translate(0, ${10})`}>
        {/* 背景和边框 */}
        <rect x={0} y={floorOffset - 10} width={LAYOUT.MAP_WIDTH} height={LAYOUT.FLOOR_HEIGHT}
          rx={12} fill="#1a2332" stroke="#2d4a6f" strokeWidth={2} />

        {/* 楼层标题 */}
        <text x={20} y={floorOffset + 18} fill="#94a3b8" fontSize={14} fontWeight="bold">
          {floor}F
        </text>

        {/* 顶部主车道 */}
        <rect x={20} y={LAYOUT.Y_TOP_LANE + floorOffset - 12} width={LAYOUT.MAP_WIDTH - 40} height={24}
          rx={4} fill="#1e3a5f" stroke="#2d5f8f" strokeWidth={1} />
        <text x={LAYOUT.MAP_WIDTH / 2} y={LAYOUT.Y_TOP_LANE + floorOffset + 4} textAnchor="middle"
          fill="#4a7ab5" fontSize={10}>主车道</text>
        {/* 车道方向箭头 */}
        <text x={50} y={LAYOUT.Y_TOP_LANE + floorOffset + 5} fill="#4a7ab5" fontSize={16}>→</text>
        <text x={LAYOUT.MAP_WIDTH - 60} y={LAYOUT.Y_TOP_LANE + floorOffset + 5} fill="#4a7ab5" fontSize={16}>→</text>

        {/* 中间主车道 */}
        <rect x={20} y={LAYOUT.Y_MID_LANE + floorOffset - 12} width={LAYOUT.MAP_WIDTH - 40} height={24}
          rx={4} fill="#1e3a5f" stroke="#2d5f8f" strokeWidth={1} />
        <text x={LAYOUT.MAP_WIDTH / 2} y={LAYOUT.Y_MID_LANE + floorOffset + 4} textAnchor="middle"
          fill="#4a7ab5" fontSize={10}>主车道</text>
        <text x={LAYOUT.MAP_WIDTH - 60} y={LAYOUT.Y_MID_LANE + floorOffset + 5} fill="#4a7ab5" fontSize={16}>←</text>
        <text x={50} y={LAYOUT.Y_MID_LANE + floorOffset + 5} fill="#4a7ab5" fontSize={16}>←</text>

        {/* 底部主车道 */}
        <rect x={20} y={LAYOUT.Y_BOT_LANE + floorOffset - 12} width={LAYOUT.MAP_WIDTH - 40} height={24}
          rx={4} fill="#1e3a5f" stroke="#2d5f8f" strokeWidth={1} />
        <text x={LAYOUT.MAP_WIDTH / 2} y={LAYOUT.Y_BOT_LANE + floorOffset + 4} textAnchor="middle"
          fill="#4a7ab5" fontSize={10}>主车道</text>
        <text x={50} y={LAYOUT.Y_BOT_LANE + floorOffset + 5} fill="#4a7ab5" fontSize={16}>→</text>
        <text x={LAYOUT.MAP_WIDTH - 60} y={LAYOUT.Y_BOT_LANE + floorOffset + 5} fill="#4a7ab5" fontSize={16}>→</text>

        {/* 入口/出口标记 */}
        {[300, 580].map((x, idx) => (
          <g key={`entrance-${idx}`}>
            {/* 入口 */}
            <rect x={x - 35} y={LAYOUT.Y_TOP_LANE + floorOffset - 45} width={70} height={28}
              rx={6} fill="#16a34a" stroke="#22c55e" strokeWidth={1} />
            <text x={x} y={LAYOUT.Y_TOP_LANE + floorOffset - 27} textAnchor="middle"
              fill="white" fontSize={11} fontWeight="bold">
              {idx === 0 ? '1号入口' : '2号入口'}
            </text>
            {/* 出口 */}
            <rect x={x - 35} y={LAYOUT.Y_BOT_LANE + floorOffset + 20} width={70} height={28}
              rx={6} fill="#dc2626" stroke="#ef4444" strokeWidth={1} />
            <text x={x} y={LAYOUT.Y_BOT_LANE + floorOffset + 38} textAnchor="middle"
              fill="white" fontSize={11} fontWeight="bold">
              {idx === 0 ? '1号出口' : '2号出口'}
            </text>
          </g>
        ))}

        {/* 电梯 */}
        <g>
          <rect x={LAYOUT.MAP_WIDTH / 2 - 18} y={LAYOUT.Y_MID_LANE + floorOffset - 10} width={36} height={20}
            rx={4} fill="#7c3aed" stroke="#a78bfa" strokeWidth={1} />
          <text x={LAYOUT.MAP_WIDTH / 2} y={LAYOUT.Y_MID_LANE + floorOffset + 4} textAnchor="middle"
            fill="white" fontSize={8} fontWeight="bold">电梯</text>
        </g>

        {/* 区域和车位 */}
        {zones.map((zone, zoneIdx) => {
          const areaX = LAYOUT.zoneX(zoneIdx);
          return (
            <g key={`zone-${zone}`}>
              {/* 区域背景 */}
              <rect x={areaX - 5} y={LAYOUT.Y_ZONE_TOP + floorOffset - 30}
                width={LAYOUT.ZONE_WIDTH + 10} height={LAYOUT.Y_ZONE_BOT - LAYOUT.Y_ZONE_TOP + 60}
                rx={6} fill="#0f1d2e" stroke="#1e3a5f" strokeWidth={1} opacity={0.6} />
              {/* 区域标签 */}
              <text x={areaX + LAYOUT.ZONE_WIDTH / 2} y={LAYOUT.Y_ZONE_TOP + floorOffset - 35}
                textAnchor="middle" fill="#60a5fa" fontSize={13} fontWeight="bold">
                {zone}区
              </text>

              {/* 绘制20个车位 */}
              {Array.from({ length: 20 }).map((_, i) => {
                const spaceNumber = `${floor}${zone}${String(i + 1).padStart(2, '0')}`;
                const col = i % 5;
                const row = Math.floor(i / 5);
                const sx = LAYOUT.spaceX(zoneIdx, col);
                const status = spaceStatusMap[spaceNumber] || 'available';
                const isSelected = endPoint === `space-${spaceNumber}`;
                const isTarget = targetSpaceNumber === spaceNumber;
                const isOnPath = navResult?.path.includes(`space-${spaceNumber}`);

                let sy: number;
                let textY: number;
                if (row === 0) {
                  sy = LAYOUT.Y_ZONE_TOP + floorOffset - 18;
                  textY = sy + 5;
                } else if (row === 1) {
                  sy = LAYOUT.Y_ZONE_MID_TOP + floorOffset + 12;
                  textY = sy + 5;
                } else if (row === 2) {
                  sy = LAYOUT.Y_ZONE_MID_BOT + floorOffset - 18;
                  textY = sy + 5;
                } else {
                  sy = LAYOUT.Y_ZONE_BOT + floorOffset + 12;
                  textY = sy + 5;
                }

                // 车位颜色
                let fillColor = '#22c55e'; // available - 绿色
                let strokeColor = '#16a34a';
                if (status === 'occupied') {
                  fillColor = '#ef4444'; // 红色
                  strokeColor = '#dc2626';
                } else if (status === 'reserved') {
                  fillColor = '#eab308'; // 黄色
                  strokeColor = '#ca8a04';
                } else if (status === 'maintenance') {
                  fillColor = '#6b7280'; // 灰色
                  strokeColor = '#4b5563';
                }

                if (isSelected || isTarget) {
                  fillColor = '#3b82f6';
                  strokeColor = '#60a5fa';
                }

                if (isOnPath) {
                  fillColor = '#f59e0b';
                  strokeColor = '#d97706';
                }

                return (
                  <g key={spaceNumber}
                    onClick={() => {
                      if (status === 'available' || isTarget) {
                        setEndPoint(`space-${spaceNumber}`);
                      }
                    }}
                    className={status === 'available' || isTarget ? 'cursor-pointer' : 'cursor-default'}
                  >
                    <rect x={sx - 12} y={sy - 8} width={26} height={16}
                      rx={3} fill={fillColor} stroke={strokeColor} strokeWidth={1}
                      opacity={isSelected || isTarget ? 1 : 0.8}
                    />
                    <text x={sx + 1} y={textY} textAnchor="middle"
                      fill="white" fontSize={7} fontWeight="bold">
                      {String(i + 1).padStart(2, '0')}
                    </text>
                    {isTarget && (
                      <circle cx={sx + 1} cy={sy - 12} r={4} fill="#3b82f6" stroke="white" strokeWidth={1.5}>
                        <animate attributeName="r" values="4;6;4" dur="1.5s" repeatCount="indefinite" />
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* 区域车道 */}
              <line x1={areaX} y1={LAYOUT.Y_ZONE_TOP + floorOffset - 1}
                x2={areaX + LAYOUT.ZONE_WIDTH} y2={LAYOUT.Y_ZONE_TOP + floorOffset - 1}
                stroke="#2d5f8f" strokeWidth={1} strokeDasharray="3,3" />
              <line x1={areaX} y1={LAYOUT.Y_ZONE_MID_TOP + floorOffset + 9}
                x2={areaX + LAYOUT.ZONE_WIDTH} y2={LAYOUT.Y_ZONE_MID_TOP + floorOffset + 9}
                stroke="#2d5f8f" strokeWidth={1} strokeDasharray="3,3" />
              <line x1={areaX} y1={LAYOUT.Y_ZONE_MID_BOT + floorOffset - 1}
                x2={areaX + LAYOUT.ZONE_WIDTH} y2={LAYOUT.Y_ZONE_MID_BOT + floorOffset - 1}
                stroke="#2d5f8f" strokeWidth={1} strokeDasharray="3,3" />
              <line x1={areaX} y1={LAYOUT.Y_ZONE_BOT + floorOffset + 9}
                x2={areaX + LAYOUT.ZONE_WIDTH} y2={LAYOUT.Y_ZONE_BOT + floorOffset + 9}
                stroke="#2d5f8f" strokeWidth={1} strokeDasharray="3,3" />
            </g>
          );
        })}

        {/* 导航路径 */}
        {navResult && (
          <g>
            {/* 路径阴影 */}
            <polyline
              points={animProgress >= 100 ? pathPoints : animatedPathPoints}
              fill="none" stroke="#f59e0b" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round"
              opacity={0.3}
            />
            {/* 路径主线 */}
            <polyline
              points={animProgress >= 100 ? pathPoints : animatedPathPoints}
              fill="none" stroke="#f59e0b" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
              strokeDasharray="12,6"
            >
              {animProgress >= 100 && (
                <animate attributeName="stroke-dashoffset" values="0;-18" dur="1s" repeatCount="indefinite" />
              )}
            </polyline>
            {/* 起点标记 */}
            {navResult.path.length > 0 && (() => {
              const startNode = navGraph.nodes[navResult.path[0]];
              return startNode ? (
                <circle cx={startNode.x} cy={startNode.y} r={8} fill="#16a34a" stroke="white" strokeWidth={2}>
                  <animate attributeName="r" values="8;10;8" dur="2s" repeatCount="indefinite" />
                </circle>
              ) : null;
            })()}
            {/* 终点标记 */}
            {navResult.path.length > 1 && animProgress >= 80 && (() => {
              const endNode = navGraph.nodes[navResult.path[navResult.path.length - 1]];
              return endNode ? (
                <g>
                  <circle cx={endNode.x} cy={endNode.y} r={8} fill="#ef4444" stroke="white" strokeWidth={2}>
                    <animate attributeName="r" values="8;10;8" dur="2s" repeatCount="indefinite" />
                  </circle>
                  <text x={endNode.x} y={endNode.y + 4} textAnchor="middle" fill="white" fontSize={7} fontWeight="bold">
                    P
                  </text>
                </g>
              ) : null;
            })()}
          </g>
        )}
      </g>
    );
  };

  return (
    <div className="space-y-4">
      {/* 控制面板 */}
      <Card className="shadow">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Navigation className="w-5 h-5 text-blue-600" />
            停车场导航
          </CardTitle>
          <CardDescription>选择起点和目标车位，获取导航路线</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 起点选择 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">起点</label>
              <Select value={startPoint} onValueChange={setStartPoint}>
                <SelectTrigger className="bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="entrance-1-f1">1号入口 (1层)</SelectItem>
                  <SelectItem value="entrance-2-f1">2号入口 (1层)</SelectItem>
                  <SelectItem value="entrance-1-f2">3号入口 (2层)</SelectItem>
                  <SelectItem value="entrance-2-f2">4号入口 (2层)</SelectItem>
                  <SelectItem value="elevator-f1">电梯 (1层)</SelectItem>
                  <SelectItem value="elevator-f2">电梯 (2层)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">目标车位</label>
              <Select value={endPoint} onValueChange={setEndPoint}>
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="选择目标车位" />
                </SelectTrigger>
                <SelectContent>
                  {spaces.map(s => (
                    <SelectItem
                      key={s.id}
                      value={`space-${s.spaceNumber}`}
                      disabled={s.status === 'occupied'}
                    >
                      {s.spaceNumber} - {s.status === 'available' ? '空闲' : s.status === 'occupied' ? '已占用' : s.status === 'reserved' ? '预留' : '维护中'}
                      {s.type !== 'standard' && ` (${s.type === 'vip' ? 'VIP' : s.type === 'large' ? '大型' : '无障碍'})`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* 推荐车位 */}
          {recommendedSpace && !endPoint && (
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <LocateFixed className="w-4 h-4 text-blue-600" />
                <span className="text-sm text-blue-800">
                  推荐最近车位: <strong>{recommendedSpace.spaceNumber}</strong>
                </span>
              </div>
              <Button size="sm" variant="outline"
                className="bg-blue-600 text-white hover:bg-blue-700 border-0"
                onClick={() => {
                  setEndPoint(`space-${recommendedSpace.spaceNumber}`);
                  setSelectedFloor(String(recommendedSpace.floor));
                }}>
                选择
              </Button>
            </div>
          )}

          {/* 操作按钮 */}
          <div className="flex gap-2">
            <Button
              onClick={handleNavigate}
              disabled={!endPoint || isAnimating}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              <Navigation className="w-4 h-4 mr-2" />
              {isAnimating ? '规划中...' : '开始导航'}
            </Button>
            {navResult && (
              <Button variant="outline" onClick={handleReset}>
                <RotateCcw className="w-4 h-4 mr-2" />
                重置
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 地图 */}
      <Card className="shadow overflow-hidden">
        <CardContent className="p-0">
          {/* 楼层切换 */}
          <div className="flex border-b bg-gray-50">
            <button
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                selectedFloor === '1' ? 'text-blue-600 border-b-2 border-blue-600 bg-white' : 'text-gray-500'
              }`}
              onClick={() => setSelectedFloor('1')}
            >
              1层
            </button>
            <button
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                selectedFloor === '2' ? 'text-blue-600 border-b-2 border-blue-600 bg-white' : 'text-gray-500'
              }`}
              onClick={() => setSelectedFloor('2')}
            >
              2层
            </button>
          </div>

          {/* SVG 地图 */}
          <div className="overflow-x-auto">
            <svg
              width={LAYOUT.MAP_WIDTH}
              height={LAYOUT.FLOOR_HEIGHT}
              viewBox={`0 0 ${LAYOUT.MAP_WIDTH} ${LAYOUT.FLOOR_HEIGHT}`}
              className="w-full"
              style={{ minWidth: 600 }}
            >
              {renderFloorMap()}
            </svg>
          </div>

          {/* 图例 */}
          <div className="flex flex-wrap gap-4 p-3 bg-gray-50 border-t text-xs">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-green-500"></div> 空闲
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-red-500"></div> 已占用
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-yellow-500"></div> 预留
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-gray-500"></div> 维护中
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded bg-blue-500"></div> 已选目标
            </div>
            <div className="flex items-center gap-1">
              <div className="w-8 h-1 rounded bg-amber-500"></div> 导航路线
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 导航步骤 */}
      {navResult && (
        <Card className="shadow">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-lg">
              <div className="flex items-center gap-2">
                <Footprints className="w-5 h-5 text-blue-600" />
                导航指引
              </div>
              <div className="flex gap-3 text-sm font-normal text-gray-500">
                <span>距离: {navResult.totalDistance}m</span>
                <span>步行约 {Math.ceil(navResult.estimatedTime / 60)}分钟</span>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              {navResult.steps.map((step, idx) => (
                <div
                  key={idx}
                  className={`flex items-center gap-3 p-3 rounded-lg transition-colors cursor-pointer ${
                    currentStep === idx ? 'bg-blue-50 border border-blue-200' : 'hover:bg-gray-50'
                  }`}
                  onClick={() => setCurrentStep(idx)}
                >
                  {/* 步骤序号 */}
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    currentStep === idx ? 'bg-blue-600 text-white' :
                    idx < currentStep ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'
                  }`}>
                    {idx + 1}
                  </div>

                  {/* 方向图标 */}
                  <div className={`flex-shrink-0 ${
                    step.direction === 'left' ? 'rotate-[-90deg]' :
                    step.direction === 'right' ? 'rotate-90deg' :
                    step.direction === 'u-turn' ? 'rotate-180deg' : ''
                  }`}>
                    {step.direction === 'left' || step.direction === 'right' ? (
                      <ArrowRight className="w-4 h-4 text-blue-600" />
                    ) : step.direction === 'u-turn' ? (
                      <RotateCcw className="w-4 h-4 text-orange-500" />
                    ) : (
                      <ArrowRight className="w-4 h-4 text-gray-400" />
                    )}
                  </div>

                  {/* 导航文字 */}
                  <div className="flex-1 min-w-0">
                    <div className={`text-sm ${currentStep === idx ? 'text-blue-700 font-medium' : 'text-gray-700'}`}>
                      {step.instruction}
                    </div>
                  </div>

                  {/* 距离 */}
                  <Badge variant="outline" className="text-xs flex-shrink-0">
                    {step.distance}m
                  </Badge>

                  <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
