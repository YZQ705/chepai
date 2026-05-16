// 停车场导航 - 图定义与寻路算法

// 导航节点
export interface NavNode {
  id: string;
  x: number; // SVG 坐标
  y: number;
  type: 'entrance' | 'exit' | 'intersection' | 'zone_entry' | 'space' | 'elevator';
  label?: string;
  floor: number;
  zone?: string;
  spaceNumber?: string;
}

// 导航边
export interface NavEdge {
  from: string;
  to: string;
  weight: number; // 距离权重
}

// 导航图
export interface NavGraph {
  nodes: Record<string, NavNode>;
  edges: NavEdge[];
}

// 导航路径步骤
export interface NavStep {
  instruction: string;     // 导航指令文字
  nodeIds: string[];       // 经过的节点
  distance: number;        // 本段距离（米）
  direction?: 'straight' | 'left' | 'right' | 'u-turn'; // 方向
}

// 导航结果
export interface NavResult {
  path: string[];          // 节点 ID 序列
  steps: NavStep[];        // 导航步骤
  totalDistance: number;   // 总距离（米）
  estimatedTime: number;   // 预计步行时间（秒）
}

// ============ 停车场布局定义 ============
// 每层 4 个区域（A/B/C/D），每个区域 20 个车位
// 布局:
//   [入口1]  [入口2]
//   ═══ 顶部主车道 ═══
//   A01-A05  B01-B05  C01-C05  D01-D05
//   ─── 区域车道 ───
//   A06-A10  B06-B10  C06-C10  D06-D10
//   ═══ 中间主车道 ═══
//   A11-A15  B11-B15  C11-C15  D11-D15
//   ─── 区域车道 ───
//   A16-A20  B16-B20  C16-C20  D16-D20
//   ═══ 底部主车道 ═══
//   [出口1]  [出口2]

// SVG 地图尺寸
const MAP_WIDTH = 900;
const MAP_HEIGHT = 620;

// 关键 Y 坐标（车道中心线）
const Y_TOP_LANE = 60;
const Y_ZONE_TOP = 120;    // A01-A05 上排
const Y_ZONE_MID_TOP = 155; // A06-A10 上排
const Y_MID_LANE = 195;    // 中间主车道
const Y_ZONE_MID_BOT = 235; // A11-A15 下排
const Y_ZONE_BOT = 270;    // A16-A20 下排
const Y_BOT_LANE = 310;    // 底部主车道

// 2层偏移
const FLOOR_2_OFFSET = 300;

// 区域 X 起始位置
const ZONE_X_START = 80;
const ZONE_WIDTH = 195;     // 每个区域宽度
const ZONE_GAP = 10;        // 区域间隔

// 获取区域 X 坐标
function zoneX(zoneIndex: number): number {
  return ZONE_X_START + zoneIndex * (ZONE_WIDTH + ZONE_GAP);
}

// 获取车位 X 坐标（区域内的 5 列）
function spaceX(zoneIndex: number, col: number): number {
  return zoneX(zoneIndex) + 18 + col * 34;
}

// ============ 构建导航图 ============
export function buildNavGraph(floor: number): NavGraph {
  const nodes: Record<string, NavNode> = {};
  const edges: NavEdge[] = [];
  const floorOffset = (floor - 1) * FLOOR_2_OFFSET;
  const floorSuffix = `f${floor}`;
  const zones = ['A', 'B', 'C', 'D'];

  // --- 入口节点 ---
  const entrance1X = 300;
  const entrance2X = 580;

  nodes[`entrance-1-${floorSuffix}`] = {
    id: `entrance-1-${floorSuffix}`, x: entrance1X, y: Y_TOP_LANE - 30 + floorOffset,
    type: 'entrance', label: `${floor}号入口`, floor, zone: undefined,
  };
  nodes[`entrance-2-${floorSuffix}`] = {
    id: `entrance-2-${floorSuffix}`, x: entrance2X, y: Y_TOP_LANE - 30 + floorOffset,
    type: 'entrance', label: `${floor + 2}号入口`, floor, zone: undefined,
  };

  // --- 出口节点 ---
  nodes[`exit-1-${floorSuffix}`] = {
    id: `exit-1-${floorSuffix}`, x: entrance1X, y: Y_BOT_LANE + 30 + floorOffset,
    type: 'exit', label: `${floor}号出口`, floor, zone: undefined,
  };
  nodes[`exit-2-${floorSuffix}`] = {
    id: `exit-2-${floorSuffix}`, x: entrance2X, y: Y_BOT_LANE + 30 + floorOffset,
    type: 'exit', label: `${floor + 2}号出口`, floor, zone: undefined,
  };

  // --- 主车道节点（顶部） ---
  const topLaneNodes: string[] = [];
  for (let i = 0; i <= 10; i++) {
    const id = `top-lane-${i}-${floorSuffix}`;
    const x = 30 + i * 86;
    nodes[id] = {
      id, x, y: Y_TOP_LANE + floorOffset,
      type: 'intersection', floor,
    };
    topLaneNodes.push(id);
  }

  // 顶部车道连线
  for (let i = 0; i < topLaneNodes.length - 1; i++) {
    edges.push({ from: topLaneNodes[i], to: topLaneNodes[i + 1], weight: 20 });
    edges.push({ from: topLaneNodes[i + 1], to: topLaneNodes[i], weight: 20 });
  }

  // 入口连接到顶部车道
  const entrance1LaneIdx = Math.round((entrance1X - 30) / 86);
  const entrance2LaneIdx = Math.round((entrance2X - 30) / 86);
  edges.push({ from: `entrance-1-${floorSuffix}`, to: topLaneNodes[entrance1LaneIdx], weight: 10 });
  edges.push({ from: topLaneNodes[entrance1LaneIdx], to: `entrance-1-${floorSuffix}`, weight: 10 });
  edges.push({ from: `entrance-2-${floorSuffix}`, to: topLaneNodes[entrance2LaneIdx], weight: 10 });
  edges.push({ from: topLaneNodes[entrance2LaneIdx], to: `entrance-2-${floorSuffix}`, weight: 10 });

  // --- 主车道节点（中间） ---
  const midLaneNodes: string[] = [];
  for (let i = 0; i <= 10; i++) {
    const id = `mid-lane-${i}-${floorSuffix}`;
    const x = 30 + i * 86;
    nodes[id] = {
      id, x, y: Y_MID_LANE + floorOffset,
      type: 'intersection', floor,
    };
    midLaneNodes.push(id);
  }

  // 中间车道连线
  for (let i = 0; i < midLaneNodes.length - 1; i++) {
    edges.push({ from: midLaneNodes[i], to: midLaneNodes[i + 1], weight: 20 });
    edges.push({ from: midLaneNodes[i + 1], to: midLaneNodes[i], weight: 20 });
  }

  // --- 主车道节点（底部） ---
  const botLaneNodes: string[] = [];
  for (let i = 0; i <= 10; i++) {
    const id = `bot-lane-${i}-${floorSuffix}`;
    const x = 30 + i * 86;
    nodes[id] = {
      id, x, y: Y_BOT_LANE + floorOffset,
      type: 'intersection', floor,
    };
    botLaneNodes.push(id);
  }

  // 底部车道连线
  for (let i = 0; i < botLaneNodes.length - 1; i++) {
    edges.push({ from: botLaneNodes[i], to: botLaneNodes[i + 1], weight: 20 });
    edges.push({ from: botLaneNodes[i + 1], to: botLaneNodes[i], weight: 20 });
  }

  // 出口连接到底部车道
  edges.push({ from: `exit-1-${floorSuffix}`, to: botLaneNodes[entrance1LaneIdx], weight: 10 });
  edges.push({ from: botLaneNodes[entrance1LaneIdx], to: `exit-1-${floorSuffix}`, weight: 10 });
  edges.push({ from: `exit-2-${floorSuffix}`, to: botLaneNodes[entrance2LaneIdx], weight: 10 });
  edges.push({ from: botLaneNodes[entrance2LaneIdx], to: `exit-2-${floorSuffix}`, weight: 10 });

  // --- 电梯节点 ---
  nodes[`elevator-${floorSuffix}`] = {
    id: `elevator-${floorSuffix}`,
    x: MAP_WIDTH / 2, y: Y_MID_LANE + floorOffset,
    type: 'elevator', label: '电梯', floor,
  };
  const midLaneElevIdx = Math.round((MAP_WIDTH / 2 - 30) / 86);
  if (midLaneElevIdx < midLaneNodes.length) {
    edges.push({ from: `elevator-${floorSuffix}`, to: midLaneNodes[midLaneElevIdx], weight: 5 });
    edges.push({ from: midLaneNodes[midLaneElevIdx], to: `elevator-${floorSuffix}`, weight: 5 });
  }

  // --- 区域内部节点和车位 ---
  zones.forEach((zone, zoneIdx) => {
    // 每个区域有4条区域车道（top-row1, top-row2, bot-row1, bot-row2）
    const areaX = zoneX(zoneIdx);

    // 区域入口节点（从主车道进入区域的连接点）
    // 上半区入口
    const topEntryIdx = Math.round((areaX + ZONE_WIDTH / 2 - 30) / 86);
    const topEntryId = `zone-top-entry-${zone}-${floorSuffix}`;
    nodes[topEntryId] = {
      id: topEntryId, x: areaX + ZONE_WIDTH / 2, y: Y_ZONE_TOP + floorOffset,
      type: 'zone_entry', label: `${zone}区入口`, floor, zone,
    };

    // 上半区入口连接到顶部车道
    if (topEntryIdx >= 0 && topEntryIdx < topLaneNodes.length) {
      edges.push({ from: topLaneNodes[topEntryIdx], to: topEntryId, weight: 15 });
      edges.push({ from: topEntryId, to: topLaneNodes[topEntryIdx], weight: 15 });
    }
    // 上半区入口连接到中间车道
    if (topEntryIdx >= 0 && topEntryIdx < midLaneNodes.length) {
      edges.push({ from: midLaneNodes[topEntryIdx], to: topEntryId, weight: 15 });
      edges.push({ from: topEntryId, to: midLaneNodes[topEntryIdx], weight: 15 });
    }

    // 上半区车道节点
    const topRow1LaneId = `zone-top-row1-lane-${zone}-${floorSuffix}`;
    const topRow2LaneId = `zone-top-row2-lane-${zone}-${floorSuffix}`;
    nodes[topRow1LaneId] = {
      id: topRow1LaneId, x: areaX + ZONE_WIDTH / 2, y: Y_ZONE_TOP + floorOffset - 15,
      type: 'zone_entry', floor, zone,
    };
    nodes[topRow2LaneId] = {
      id: topRow2LaneId, x: areaX + ZONE_WIDTH / 2, y: Y_ZONE_MID_TOP + floorOffset + 10,
      type: 'zone_entry', floor, zone,
    };
    edges.push({ from: topEntryId, to: topRow1LaneId, weight: 3 });
    edges.push({ from: topRow1LaneId, to: topEntryId, weight: 3 });
    edges.push({ from: topEntryId, to: topRow2LaneId, weight: 3 });
    edges.push({ from: topRow2LaneId, to: topEntryId, weight: 3 });

    // 下半区入口
    const botEntryId = `zone-bot-entry-${zone}-${floorSuffix}`;
    nodes[botEntryId] = {
      id: botEntryId, x: areaX + ZONE_WIDTH / 2, y: Y_ZONE_MID_BOT + floorOffset,
      type: 'zone_entry', label: `${zone}区入口`, floor, zone,
    };

    if (topEntryIdx >= 0 && topEntryIdx < midLaneNodes.length) {
      edges.push({ from: midLaneNodes[topEntryIdx], to: botEntryId, weight: 15 });
      edges.push({ from: botEntryId, to: midLaneNodes[topEntryIdx], weight: 15 });
    }
    if (topEntryIdx >= 0 && topEntryIdx < botLaneNodes.length) {
      edges.push({ from: botLaneNodes[topEntryIdx], to: botEntryId, weight: 15 });
      edges.push({ from: botEntryId, to: botLaneNodes[topEntryIdx], weight: 15 });
    }

    // 下半区车道节点
    const botRow1LaneId = `zone-bot-row1-lane-${zone}-${floorSuffix}`;
    const botRow2LaneId = `zone-bot-row2-lane-${zone}-${floorSuffix}`;
    nodes[botRow1LaneId] = {
      id: botRow1LaneId, x: areaX + ZONE_WIDTH / 2, y: Y_ZONE_MID_BOT + floorOffset - 15,
      type: 'zone_entry', floor, zone,
    };
    nodes[botRow2LaneId] = {
      id: botRow2LaneId, x: areaX + ZONE_WIDTH / 2, y: Y_ZONE_BOT + floorOffset + 10,
      type: 'zone_entry', floor, zone,
    };
    edges.push({ from: botEntryId, to: botRow1LaneId, weight: 3 });
    edges.push({ from: botRow1LaneId, to: botEntryId, weight: 3 });
    edges.push({ from: botEntryId, to: botRow2LaneId, weight: 3 });
    edges.push({ from: botRow2LaneId, to: botEntryId, weight: 3 });

    // --- 添加车位节点 ---
    for (let i = 1; i <= 20; i++) {
      const spaceNumber = `${floor}${zone}${String(i).padStart(2, '0')}`;
      const col = (i - 1) % 5;
      const row = Math.floor((i - 1) / 5); // 0-3

      let sx: number, sy: number, laneId: string;
      if (row === 0) {
        // 上排上半区 A01-A05
        sx = spaceX(zoneIdx, col);
        sy = Y_ZONE_TOP + floorOffset - 20;
        laneId = topRow1LaneId;
      } else if (row === 1) {
        // 下排上半区 A06-A10
        sx = spaceX(zoneIdx, col);
        sy = Y_ZONE_MID_TOP + floorOffset + 22;
        laneId = topRow2LaneId;
      } else if (row === 2) {
        // 上排下半区 A11-A15
        sx = spaceX(zoneIdx, col);
        sy = Y_ZONE_MID_BOT + floorOffset - 20;
        laneId = botRow1LaneId;
      } else {
        // 下排下半区 A16-A20
        sx = spaceX(zoneIdx, col);
        sy = Y_ZONE_BOT + floorOffset + 22;
        laneId = botRow2LaneId;
      }

      const spaceNodeId = `space-${spaceNumber}`;
      nodes[spaceNodeId] = {
        id: spaceNodeId, x: sx, y: sy,
        type: 'space', label: spaceNumber, floor, zone, spaceNumber,
      };
      edges.push({ from: spaceNodeId, to: laneId, weight: 5 });
      edges.push({ from: laneId, to: spaceNodeId, weight: 5 });
    }
  });

  // 纵向连接：顶部车道和中间车道之间的竖向连接
  for (let i = 0; i < topLaneNodes.length; i++) {
    edges.push({ from: topLaneNodes[i], to: midLaneNodes[i], weight: 30 });
    edges.push({ from: midLaneNodes[i], to: topLaneNodes[i], weight: 30 });
  }
  for (let i = 0; i < midLaneNodes.length; i++) {
    edges.push({ from: midLaneNodes[i], to: botLaneNodes[i], weight: 30 });
    edges.push({ from: botLaneNodes[i], to: midLaneNodes[i], weight: 30 });
  }

  return { nodes, edges };
}

// ============ A* 寻路算法 ============
function heuristic(a: NavNode, b: NavNode): number {
  // 欧几里得距离
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2) / 10;
}

export function findPath(graph: NavGraph, startId: string, endId: string): NavResult | null {
  const { nodes, edges } = graph;

  if (!nodes[startId] || !nodes[endId]) return null;

  // 构建邻接表
  const adjacency: Record<string, Array<{ nodeId: string; weight: number }>> = {};
  edges.forEach(edge => {
    if (!adjacency[edge.from]) adjacency[edge.from] = [];
    adjacency[edge.from].push({ nodeId: edge.to, weight: edge.weight });
  });

  // A* 算法
  const openSet = new Set<string>([startId]);
  const cameFrom: Record<string, string> = {};
  const gScore: Record<string, number> = { [startId]: 0 };
  const fScore: Record<string, number> = { [startId]: heuristic(nodes[startId], nodes[endId]) };

  while (openSet.size > 0) {
    // 找 fScore 最小的节点
    let current = '';
    let minF = Infinity;
    openSet.forEach(nodeId => {
      const f = fScore[nodeId] ?? Infinity;
      if (f < minF) {
        minF = f;
        current = nodeId;
      }
    });

    if (current === endId) {
      // 重建路径
      const path: string[] = [current];
      while (cameFrom[current]) {
        current = cameFrom[current];
        path.unshift(current);
      }
      return buildNavResult(graph, path);
    }

    openSet.delete(current);

    const neighbors = adjacency[current] || [];
    for (const neighbor of neighbors) {
      const tentativeG = (gScore[current] ?? Infinity) + neighbor.weight;
      if (tentativeG < (gScore[neighbor.nodeId] ?? Infinity)) {
        cameFrom[neighbor.nodeId] = current;
        gScore[neighbor.nodeId] = tentativeG;
        fScore[neighbor.nodeId] = tentativeG + heuristic(nodes[neighbor.nodeId], nodes[endId]);
        openSet.add(neighbor.nodeId);
      }
    }
  }

  return null; // 无路径
}

// 构建导航结果
function buildNavResult(graph: NavGraph, path: string[]): NavResult {
  const { nodes } = graph;
  const steps: NavStep[] = [];
  let totalDistance = 0;

  let i = 0;
  while (i < path.length) {
    const currentNode = nodes[path[i]];
    const nextNode = path[i + 1] ? nodes[path[i + 1]] : null;

    if (!nextNode) break;

    // 计算距离
    const dist = Math.sqrt(
      (nextNode.x - currentNode.x) ** 2 + (nextNode.y - currentNode.y) ** 2
    ) / 10; // 换算成"米"
    const distM = Math.round(dist * 3); // 缩放为实际距离（约3米/单位）

    // 判断方向
    let direction: NavStep['direction'] = 'straight';
    if (path[i + 2]) {
      const prevNode = nodes[path[i]];
      const midNode = nodes[path[i + 1]];
      const afterNode = nodes[path[i + 2]];
      const dx1 = midNode.x - prevNode.x;
      const dy1 = midNode.y - prevNode.y;
      const dx2 = afterNode.x - midNode.x;
      const dy2 = afterNode.y - midNode.y;
      const cross = dx1 * dy2 - dy1 * dx2;
      const dot = dx1 * dx2 + dy1 * dy2;
      if (dot < 0) {
        direction = 'u-turn';
      } else if (cross > 100) {
        direction = 'left';
      } else if (cross < -100) {
        direction = 'right';
      }
    }

    // 生成导航指令
    let instruction = '';
    const nextType = nextNode.type;
    const currentType = currentNode.type;

    if (currentType === 'entrance') {
      instruction = `从${currentNode.label || '入口'}进入停车场`;
    } else if (currentType === 'exit') {
      instruction = `到达${currentNode.label || '出口'}，驶离停车场`;
    } else if (nextType === 'space') {
      instruction = `到达目标车位 ${nextNode.spaceNumber || nextNode.label}`;
    } else if (nextType === 'exit') {
      instruction = `前往${nextNode.label || '出口'}`;
    } else if (nextType === 'entrance') {
      instruction = `返回${nextNode.label || '入口'}`;
    } else if (direction === 'left') {
      instruction = `左转，继续行驶`;
    } else if (direction === 'right') {
      instruction = `右转，继续行驶`;
    } else if (direction === 'u-turn') {
      instruction = `掉头，继续行驶`;
    } else {
      if (currentType === 'zone_entry') {
        instruction = `驶入${nextNode.zone || ''}区，前往车位`;
      } else if (currentType === 'intersection' && nextType === 'zone_entry') {
        instruction = `进入${nextNode.zone || ''}区`;
      } else {
        instruction = `直行，继续行驶`;
      }
    }

    // 合并连续的直行步骤
    const stepNodeIds = [path[i]];
    let stepEnd = i + 1;

    // 如果当前和下一步都是直行且不是关键节点，可以合并
    if (direction === 'straight' && nextNode.type === 'intersection') {
      let j = i + 1;
      while (j < path.length - 1) {
        const mid = nodes[path[j]];
        const after = nodes[path[j + 1]];
        if (mid.type !== 'intersection') break;
        const d1x = after.x - mid.x;
        const d1y = after.y - mid.y;
        const d2x = mid.x - nodes[path[j - 1]].x;
        const d2y = mid.y - nodes[path[j - 1]].y;
        const c = d2x * d1y - d2y * d1x;
        if (Math.abs(c) > 100) break; // 有转弯，不合并
        stepNodeIds.push(path[j]);
        j++;
      }
      stepEnd = j;
    }
    stepNodeIds.push(path[stepEnd]);

    // 重新计算合并后的距离
    let mergedDist = 0;
    for (let k = i; k < stepEnd; k++) {
      const n1 = nodes[path[k]];
      const n2 = nodes[path[k + 1]];
      mergedDist += Math.sqrt((n2.x - n1.x) ** 2 + (n2.y - n1.y) ** 2) / 10 * 3;
    }

    steps.push({
      instruction,
      nodeIds: stepNodeIds,
      distance: Math.round(mergedDist),
      direction,
    });

    totalDistance += mergedDist;
    i = stepEnd;
  }

  return {
    path,
    steps,
    totalDistance: Math.round(totalDistance),
    estimatedTime: Math.round(totalDistance / 1.2), // 步行速度约 1.2m/s
  };
}

// ============ 获取车位 SVG 坐标 ============
export function getSpaceCoords(floor: number, zone: string, spaceIndex: number): { x: number; y: number } {
  const floorOffset = (floor - 1) * FLOOR_2_OFFSET;
  const zoneIdx = ['A', 'B', 'C', 'D'].indexOf(zone);
  const col = (spaceIndex - 1) % 5;
  const row = Math.floor((spaceIndex - 1) / 5);

  const sx = spaceX(zoneIdx, col);

  let sy: number;
  if (row === 0) sy = Y_ZONE_TOP + floorOffset - 20;
  else if (row === 1) sy = Y_ZONE_MID_TOP + floorOffset + 22;
  else if (row === 2) sy = Y_ZONE_MID_BOT + floorOffset - 20;
  else sy = Y_ZONE_BOT + floorOffset + 22;

  return { x: sx, y: sy };
}

// ============ 导出布局常量供 SVG 绘制使用 ============
export const LAYOUT = {
  MAP_WIDTH,
  MAP_HEIGHT,
  Y_TOP_LANE,
  Y_ZONE_TOP,
  Y_ZONE_MID_TOP,
  Y_MID_LANE,
  Y_ZONE_MID_BOT,
  Y_ZONE_BOT,
  Y_BOT_LANE,
  FLOOR_2_OFFSET,
  ZONE_X_START,
  ZONE_WIDTH,
  ZONE_GAP,
  zoneX,
  spaceX,
  FLOOR_HEIGHT: 340,
} as const;
