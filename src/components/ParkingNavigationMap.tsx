'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ParkingSpace } from '@/types';
import { MapPin, Navigation, Locate, Footprints } from 'lucide-react';

/* ============================================================
   停车场导航地图 - SVG 可视化 + A* 路径规划
   ============================================================ */

// ---- 地图常量 ----
const CELL = 36;                 // 每个格子像素大小
const COLS = 12;                 // 每行格数（道路+车位）
const ROWS_PER_ZONE = 5;        // 每个区域行数
const ROAD_ROWS = 1;            // 道路行（区域之间）
const ZONES = ['A', 'B', 'C', 'D'];

// 计算总行数：4区 × 5行车位 + 3条道路 + 2条边路
const TOTAL_ROWS = ZONES.length * ROWS_PER_ZONE + (ZONES.length - 1) * ROAD_ROWS + 2;

// 地图画布尺寸
const MAP_WIDTH = COLS * CELL;
const MAP_HEIGHT = TOTAL_ROWS * CELL;

// 格子类型
type CellType = 'road' | 'space' | 'entrance' | 'exit' | 'wall';

interface MapCell {
  row: number;
  col: number;
  type: CellType;
  spaceId?: string;
  spaceNumber?: string;
  spaceStatus?: ParkingSpace['status'];
  spaceType?: ParkingSpace['type'];
}

interface Props {
  spaces: ParkingSpace[];
  floor: number;
  targetSpaceId?: string;
  onNavigate?: (spaceId: string) => void;
}

// ---- A* 路径规划 ----
interface AStarNode {
  row: number;
  col: number;
  g: number; // 从起点到当前的实际代价
  h: number; // 启发式估计到终点的代价
  f: number; // g + h
  parent: AStarNode | null;
}

function heuristic(a: { row: number; col: number }, b: { row: number; col: number }): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

function astar(
  grid: CellType[][],
  start: { row: number; col: number },
  end: { row: number; col: number }
): { row: number; col: number }[] {
  const rows = grid.length;
  const cols = grid[0].length;

  const openSet: AStarNode[] = [];
  const closedSet = new Set<string>();

  const startNode: AStarNode = {
    row: start.row,
    col: start.col,
    g: 0,
    h: heuristic(start, end),
    f: heuristic(start, end),
    parent: null,
  };
  openSet.push(startNode);

  const key = (r: number, c: number) => `${r},${c}`;

  while (openSet.length > 0) {
    // 取 f 最小的节点
    openSet.sort((a, b) => a.f - b.f);
    const current = openSet.shift()!;

    if (current.row === end.row && current.col === end.col) {
      // 回溯路径
      const path: { row: number; col: number }[] = [];
      let node: AStarNode | null = current;
      while (node) {
        path.unshift({ row: node.row, col: node.col });
        node = node.parent;
      }
      return path;
    }

    closedSet.add(key(current.row, current.col));

    // 四方向邻居
    const neighbors = [
      { row: current.row - 1, col: current.col },
      { row: current.row + 1, col: current.col },
      { row: current.row, col: current.col - 1 },
      { row: current.row, col: current.col + 1 },
    ];

    for (const nb of neighbors) {
      if (
        nb.row < 0 || nb.row >= rows ||
        nb.col < 0 || nb.col >= cols ||
        closedSet.has(key(nb.row, nb.col))
      ) continue;

      const cellType = grid[nb.row][nb.col];
      // 只能走道路、入口、出口
      if (cellType !== 'road' && cellType !== 'entrance' && cellType !== 'exit') continue;

      const g = current.g + 1;
      const h = heuristic(nb, end);
      const f = g + h;

      const existing = openSet.find(n => n.row === nb.row && n.col === nb.col);
      if (existing) {
        if (g < existing.g) {
          existing.g = g;
          existing.f = f;
          existing.parent = current;
        }
      } else {
        openSet.push({ row: nb.row, col: nb.col, g, h, f, parent: current });
      }
    }
  }

  return []; // 无路径
}

export default function ParkingNavigationMap({ spaces, floor, targetSpaceId, onNavigate }: Props) {
  const [grid, setGrid] = useState<MapCell[][]>([]);
  const [pathGrid, setPathGrid] = useState<CellType[][]>([]);
  const [path, setPath] = useState<{ row: number; col: number }[]>([]);
  const [selectedSpace, setSelectedSpace] = useState<string | null>(null);
  const [animProgress, setAnimProgress] = useState(0);
  const [navigating, setNavigating] = useState(false);
  const animRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 构建地图网格
  const buildGrid = useCallback(() => {
    const newGrid: MapCell[][] = [];
    const newPathGrid: CellType[][] = [];
    let rowIdx = 0;

    // 顶部入口道路
    const entranceRow: MapCell[] = [];
    const entrancePath: CellType[] = [];
    for (let c = 0; c < COLS; c++) {
      if (c === 1) {
        entranceRow.push({ row: rowIdx, col: c, type: 'entrance' });
        entrancePath.push('entrance');
      } else if (c === COLS - 2) {
        entranceRow.push({ row: rowIdx, col: c, type: 'exit' });
        entrancePath.push('exit');
      } else {
        entranceRow.push({ row: rowIdx, col: c, type: 'road' });
        entrancePath.push('road');
      }
    }
    newGrid.push(entranceRow);
    newPathGrid.push(entrancePath);
    rowIdx++;

    ZONES.forEach((zone, zi) => {
      // 车位行
      for (let r = 0; r < ROWS_PER_ZONE; r++) {
        const row: MapCell[] = [];
        const pathRow: CellType[] = [];
        for (let c = 0; c < COLS; c++) {
          const spaceIdx = r * 2 + (c % 2 === 0 ? 0 : 1);
          const globalSpaceIdx = r * (COLS / 2) + Math.floor(c / 2);

          if (c % 2 === 0 && c > 0 && c < COLS - 1) {
            // 车位格子 - 左右排列，中间是通道
            const spaceNumber = `${floor}${zone}${String(globalSpaceIdx + 1).padStart(2, '0')}`;
            const space = spaces.find(s => s.spaceNumber === spaceNumber);
            row.push({
              row: rowIdx,
              col: c,
              type: 'space',
              spaceId: space?.id,
              spaceNumber,
              spaceStatus: space?.status || 'available',
              spaceType: space?.type || 'standard',
            });
            pathRow.push('space');
          } else {
            // 中间通道
            row.push({ row: rowIdx, col: c, type: 'road' });
            pathRow.push('road');
          }
        }
        newGrid.push(row);
        newPathGrid.push(pathRow);
        rowIdx++;
      }

      // 区域间道路（最后一个区域后面不加）
      if (zi < ZONES.length - 1) {
        const roadRow: MapCell[] = [];
        const roadPath: CellType[] = [];
        for (let c = 0; c < COLS; c++) {
          roadRow.push({ row: rowIdx, col: c, type: 'road' });
          roadPath.push('road');
        }
        newGrid.push(roadRow);
        newPathGrid.push(roadPath);
        rowIdx++;
      }
    });

    // 底部出口道路
    const exitRow: MapCell[] = [];
    const exitPath: CellType[] = [];
    for (let c = 0; c < COLS; c++) {
      if (c === COLS - 2) {
        exitRow.push({ row: rowIdx, col: c, type: 'exit' });
        exitPath.push('exit');
      } else {
        exitRow.push({ row: rowIdx, col: c, type: 'road' });
        exitPath.push('road');
      }
    }
    newGrid.push(exitRow);
    newPathGrid.push(exitPath);

    setGrid(newGrid);
    setPathGrid(newPathGrid);
  }, [spaces, floor]);

  useEffect(() => {
    buildGrid();
  }, [buildGrid]);

  // 当有目标车位时，自动规划路径
  useEffect(() => {
    if (targetSpaceId) {
      navigateToSpace(targetSpaceId);
    }
  }, [targetSpaceId, grid]);

  // 导航动画
  useEffect(() => {
    if (path.length > 0 && navigating) {
      setAnimProgress(0);
      let step = 0;
      animRef.current = setInterval(() => {
        step += 1;
        setAnimProgress(step);
        if (step >= path.length - 1) {
          if (animRef.current) clearInterval(animRef.current);
          setNavigating(false);
        }
      }, 120);
    }
    return () => {
      if (animRef.current) clearInterval(animRef.current);
    };
  }, [path, navigating]);

  const navigateToSpace = (spaceId: string) => {
    setSelectedSpace(spaceId);

    // 找到车位在网格中的位置
    let targetCell: { row: number; col: number } | null = null;
    for (const row of grid) {
      for (const cell of row) {
        if (cell.spaceId === spaceId) {
          // 目标是车位旁边最近的通道格
          const adjacentRoad = grid[cell.row]?.[cell.col - 1];
          if (adjacentRoad?.type === 'road') {
            targetCell = { row: adjacentRoad.row, col: adjacentRoad.col };
          } else {
            const adjacentRoad2 = grid[cell.row]?.[cell.col + 1];
            if (adjacentRoad2?.type === 'road') {
              targetCell = { row: adjacentRoad2.row, col: adjacentRoad2.col };
            }
          }
          break;
        }
      }
      if (targetCell) break;
    }

    if (!targetCell) return;

    // 入口位置
    const entrance = { row: 0, col: 1 };

    // 执行 A*
    const plannedPath = astar(pathGrid, entrance, targetCell);
    setPath(plannedPath);
    setNavigating(true);
    onNavigate?.(spaceId);
  };

  // 获取车位颜色
  const getSpaceColor = (status: string, isSelected: boolean): string => {
    if (isSelected) return '#f59e0b'; // 琥珀色高亮
    switch (status) {
      case 'available': return '#22c55e';
      case 'occupied': return '#ef4444';
      case 'reserved': return '#eab308';
      case 'maintenance': return '#6b7280';
      default: return '#94a3b8';
    }
  };

  // 渲染路径线
  const renderPath = () => {
    if (path.length < 2) return null;

    const visiblePath = path.slice(0, Math.min(animProgress + 1, path.length));
    if (visiblePath.length < 2) return null;

    const points = visiblePath.map(p => ({
      x: p.col * CELL + CELL / 2,
      y: p.row * CELL + CELL / 2,
    }));

    const pathD = points.reduce((d, p, i) => {
      return d + (i === 0 ? `M ${p.x} ${p.y}` : ` L ${p.x} ${p.y}`);
    }, '');

    return (
      <g>
        {/* 路径阴影 */}
        <path
          d={pathD}
          fill="none"
          stroke="rgba(59,130,246,0.3)"
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* 路径主线 */}
        <path
          d={pathD}
          fill="none"
          stroke="#3b82f6"
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="8 4"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="24"
            to="0"
            dur="1s"
            repeatCount="indefinite"
          />
        </path>
        {/* 当前位置标记 */}
        {visiblePath.length > 0 && (
          <circle
            cx={points[points.length - 1].x}
            cy={points[points.length - 1].y}
            r={8}
            fill="#3b82f6"
            stroke="white"
            strokeWidth={2}
          >
            <animate
              attributeName="r"
              values="6;9;6"
              dur="1s"
              repeatCount="indefinite"
            />
          </circle>
        )}
      </g>
    );
  };

  // 渲染导航步骤文字
  const renderNavSteps = () => {
    if (path.length === 0) return null;

    const steps: { icon: string; text: string }[] = [];
    let lastDir = '';

    for (let i = 1; i < path.length; i++) {
      const dr = path[i].row - path[i - 1].row;
      const dc = path[i].col - path[i - 1].col;
      let dir = '';
      if (dr < 0) dir = 'up';
      else if (dr > 0) dir = 'down';
      else if (dc < 0) dir = 'left';
      else if (dc > 0) dir = 'right';

      if (dir !== lastDir) {
        const dirText: Record<string, string> = {
          up: '向前直行',
          down: '向后走',
          left: '向左转',
          right: '向右转',
        };
        const dirIcon: Record<string, string> = {
          up: '↑',
          down: '↓',
          left: '←',
          right: '→',
        };
        steps.push({ icon: dirIcon[dir], text: dirText[dir] });
        lastDir = dir;
      }
    }

    // 找到目标车位信息
    const targetCell = grid.flat().find(c => c.spaceId === selectedSpace);

    return (
      <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <div className="flex items-center gap-2 mb-3 text-blue-800 font-semibold">
          <Navigation className="w-5 h-5" />
          导航路线
          {targetCell?.spaceNumber && (
            <Badge className="bg-blue-500 ml-2">目标: {targetCell.spaceNumber}</Badge>
          )}
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <span className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-xs">起</span>
            <span className="text-gray-700">从入口出发</span>
          </div>
          {steps.map((step, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-lg font-bold">
                {step.icon}
              </span>
              <span className="text-gray-700">{step.text}</span>
            </div>
          ))}
          <div className="flex items-center gap-2 text-sm">
            <span className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs">终</span>
            <span className="text-gray-700">
              到达目标车位 {targetCell?.spaceNumber}
              {targetCell?.spaceType === 'vip' && ' (VIP)'}
              {targetCell?.spaceType === 'large' && ' (大型车)'}
              {targetCell?.spaceType === 'disabled' && ' (无障碍)'}
            </span>
          </div>
        </div>
        <div className="mt-3 text-xs text-gray-500 flex items-center gap-1">
          <Footprints className="w-3 h-3" />
          预计步行约 {Math.ceil(path.length * 2)} 秒
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <Card className="shadow">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-blue-600" />
              停车场导航地图
              <Badge className="bg-blue-500">{floor}层</Badge>
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setPath([]);
                  setSelectedSpace(null);
                  setNavigating(false);
                }}
                className="text-gray-600"
              >
                <Locate className="w-4 h-4 mr-1" />
                重置
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* 图例 */}
          <div className="flex flex-wrap gap-4 mb-4 p-3 bg-gray-50 rounded-lg text-sm">
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-4 rounded bg-green-500" /> 空闲
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-4 rounded bg-red-500" /> 已占用
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-4 rounded bg-amber-500" /> 目标车位
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-4 rounded bg-gray-300" /> 道路
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-green-600 text-white flex items-center justify-center" style={{ fontSize: 8 }}>入</div> 入口
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-600 text-white flex items-center justify-center" style={{ fontSize: 8 }}>出</div> 出口
            </div>
          </div>

          {/* SVG 地图 */}
          <div className="overflow-auto rounded-lg border bg-white">
            <svg
              width={MAP_WIDTH}
              height={MAP_HEIGHT}
              viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
              className="block"
            >
              {/* 背景 */}
              <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#f8fafc" />

              {/* 渲染网格 */}
              {grid.map((row, ri) =>
                row.map((cell, ci) => {
                  const x = ci * CELL;
                  const y = ri * CELL;

                  if (cell.type === 'road') {
                    return (
                      <rect
                        key={`${ri}-${ci}`}
                        x={x + 1}
                        y={y + 1}
                        width={CELL - 2}
                        height={CELL - 2}
                        rx={2}
                        fill="#e2e8f0"
                      />
                    );
                  }

                  if (cell.type === 'entrance') {
                    return (
                      <g key={`${ri}-${ci}`}>
                        <rect x={x + 1} y={y + 1} width={CELL - 2} height={CELL - 2} rx={2} fill="#22c55e" />
                        <text x={x + CELL / 2} y={y + CELL / 2 + 4} textAnchor="middle" fill="white" fontSize={11} fontWeight="bold">入口</text>
                      </g>
                    );
                  }

                  if (cell.type === 'exit') {
                    return (
                      <g key={`${ri}-${ci}`}>
                        <rect x={x + 1} y={y + 1} width={CELL - 2} height={CELL - 2} rx={2} fill="#ef4444" />
                        <text x={x + CELL / 2} y={y + CELL / 2 + 4} textAnchor="middle" fill="white" fontSize={11} fontWeight="bold">出口</text>
                      </g>
                    );
                  }

                  if (cell.type === 'space') {
                    const isSelected = cell.spaceId === selectedSpace;
                    const isOnPath = path.some(p => p.row === ri && p.col === ci);
                    const fill = getSpaceColor(cell.spaceStatus || 'available', isSelected);

                    return (
                      <g
                        key={`${ri}-${ci}`}
                        onClick={() => {
                          if (cell.spaceStatus === 'available' || cell.spaceId === selectedSpace) {
                            if (cell.spaceId) navigateToSpace(cell.spaceId);
                        }}}
                        style={{ cursor: cell.spaceStatus === 'available' ? 'pointer' : 'default' }}
                      >
                        <rect
                          x={x + 2}
                          y={y + 2}
                          width={CELL - 4}
                          height={CELL - 4}
                          rx={4}
                          fill={fill}
                          stroke={isSelected ? '#f59e0b' : isOnPath ? '#3b82f6' : 'transparent'}
                          strokeWidth={isSelected ? 2.5 : isOnPath ? 2 : 0}
                          opacity={cell.spaceStatus === 'occupied' ? 0.7 : 1}
                        />
                        {/* 车位编号 */}
                        <text
                          x={x + CELL / 2}
                          y={y + CELL / 2 + 3}
                          textAnchor="middle"
                          fill="white"
                          fontSize={9}
                          fontWeight="bold"
                        >
                          {cell.spaceNumber?.slice(-2)}
                        </text>
                        {/* VIP/特殊标识 */}
                        {cell.spaceType === 'vip' && (
                          <text x={x + CELL - 6} y={y + 10} fontSize={8}>⭐</text>
                        )}
                        {cell.spaceType === 'disabled' && (
                          <text x={x + CELL - 6} y={y + 10} fontSize={8}>♿</text>
                        )}
                      </g>
                    );
                  }

                  return null;
                })
              )}

              {/* 区域标签 */}
              {ZONES.map((zone, zi) => {
                const yStart = 1 + zi * (ROWS_PER_ZONE + ROAD_ROWS);
                const yCenter = (yStart + ROWS_PER_ZONE / 2) * CELL;
                return (
                  <g key={zone}>
                    <rect
                      x={2}
                      y={yStart * CELL + 2}
                      width={CELL - 4}
                      height={ROWS_PER_ZONE * CELL - 4}
                      rx={4}
                      fill="rgba(59,130,246,0.08)"
                      stroke="rgba(59,130,246,0.2)"
                      strokeWidth={1}
                    />
                    <text
                      x={CELL / 2}
                      y={yCenter + 5}
                      textAnchor="middle"
                      fill="#3b82f6"
                      fontSize={14}
                      fontWeight="bold"
                    >
                      {zone}
                    </text>
                  </g>
                );
              })}

              {/* 导航路径 */}
              {renderPath()}
            </svg>
          </div>

          {/* 点击提示 */}
          <div className="mt-3 text-center text-sm text-gray-500">
            点击绿色（空闲）车位开始导航
          </div>

          {/* 导航步骤 */}
          {renderNavSteps()}
        </CardContent>
      </Card>
    </div>
  );
}
