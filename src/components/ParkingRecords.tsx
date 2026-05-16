'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Clock, Search, Car, DollarSign, RefreshCw } from 'lucide-react';
import { ParkingRecord } from '@/types';

export default function ParkingRecords() {
  const [records, setRecords] = useState<ParkingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchPlate, setSearchPlate] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchRecords();
  }, [page, statusFilter]);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('pageSize', '10');
      if (searchPlate) {
        params.append('plateNumber', searchPlate);
      }
      if (statusFilter !== 'all') {
        params.append('status', statusFilter);
      }

      const response = await fetch(`/api/parking/records?${params}`);
      const data = await response.json();
      
      if (data.success) {
        setRecords(data.data.data);
        setTotalPages(data.data.totalPages);
      }
    } catch (error) {
      console.error('获取停车记录失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setPage(1);
    fetchRecords();
  };

  const formatDuration = (minutes?: number) => {
    if (!minutes) return '-';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}分钟`;
    if (mins === 0) return `${hours}小时`;
    return `${hours}小时${mins}分钟`;
  };

  const formatTime = (time: string | Date) => {
    return new Date(time).toLocaleString('zh-CN');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-blue-500">停车中</Badge>;
      case 'completed':
        return <Badge className="bg-green-500">已完成</Badge>;
      case 'cancelled':
        return <Badge className="bg-gray-500">已取消</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getPaymentBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge className="bg-green-500">已支付</Badge>;
      case 'unpaid':
        return <Badge className="bg-yellow-500">未支付</Badge>;
      case 'refunded':
        return <Badge className="bg-red-500">已退款</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  // 自动刷新停车中的记录费用（每30秒）
  useEffect(() => {
    const hasActiveRecords = records.some(r => r.status === 'active');
    if (!hasActiveRecords) return;

    const timer = setInterval(() => {
      fetchRecords();
    }, 30000);

    return () => clearInterval(timer);
  }, [records]);

  return (
    <Card className="bg-white/5 backdrop-blur-lg border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-white flex items-center gap-2">
            <Clock className="w-5 h-5" />
            停车记录
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchRecords}
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 搜索和筛选 */}
        <div className="flex flex-wrap gap-2">
          <div className="flex-1 min-w-[200px]">
            <Input
              value={searchPlate}
              onChange={(e) => setSearchPlate(e.target.value.toUpperCase())}
              placeholder="搜索车牌号..."
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-500"
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-32 bg-white/10 border-white/20 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部状态</SelectItem>
              <SelectItem value="active">停车中</SelectItem>
              <SelectItem value="completed">已完成</SelectItem>
              <SelectItem value="cancelled">已取消</SelectItem>
            </SelectContent>
          </Select>
          <Button
            onClick={handleSearch}
            className="bg-blue-500 hover:bg-blue-600"
          >
            <Search className="w-4 h-4 mr-2" />
            搜索
          </Button>
        </div>

        {/* 记录表格 */}
        <div className="rounded-lg border border-white/10 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-white/5 hover:bg-white/10">
                <TableHead className="text-gray-400">车牌号</TableHead>
                <TableHead className="text-gray-400">车位</TableHead>
                <TableHead className="text-gray-400">入场时间</TableHead>
                <TableHead className="text-gray-400">出场时间</TableHead>
                <TableHead className="text-gray-400">时长</TableHead>
                <TableHead className="text-gray-400">费用</TableHead>
                <TableHead className="text-gray-400">状态</TableHead>
                <TableHead className="text-gray-400">支付</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-white py-8">
                    加载中...
                  </TableCell>
                </TableRow>
              ) : records.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-gray-400 py-8">
                    暂无记录
                  </TableCell>
                </TableRow>
              ) : (
                records.map((record) => (
                  <TableRow key={record.id} className="hover:bg-white/5">
                    <TableCell className="text-white font-mono">
                      <div className="flex items-center gap-2">
                        <Car className="w-4 h-4 text-blue-400" />
                        {record.plateNumber}
                      </div>
                    </TableCell>
                    <TableCell className="text-white">{record.spaceNumber}</TableCell>
                    <TableCell className="text-gray-300 text-sm">
                      {formatTime(record.entryTime)}
                    </TableCell>
                    <TableCell className="text-gray-300 text-sm">
                      {record.exitTime ? formatTime(record.exitTime) : '-'}
                    </TableCell>
                    <TableCell className="text-gray-300">
                      {formatDuration(record.duration)}
                    </TableCell>
                    <TableCell className="text-white">
                      <div className="flex items-center gap-1">
                        <DollarSign className="w-4 h-4 text-yellow-400" />
                        {record.fee !== undefined ? (
                          <span className={record.status === 'active' && record.fee > 0 ? 'text-orange-400 font-semibold' : ''}>
                            ¥{record.fee}
                            {record.status === 'active' && record.fee > 0 && (
                              <span className="text-xs text-gray-400 ml-1">实时</span>
                            )}
                          </span>
                        ) : (
                          <span className="text-gray-500">-</span>
                        )}
                        {'_isMonthly' in record && (record as { _isMonthly?: boolean })._isMonthly && (
                          <Badge className="bg-purple-500 text-xs ml-1">月卡</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(record.status)}</TableCell>
                    <TableCell>{getPaymentBadge(record.paymentStatus)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* 分页 */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              上一页
            </Button>
            <span className="text-white px-4">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              下一页
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
