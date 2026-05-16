'use client';

import { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Camera, Upload, CheckCircle, XCircle, Car, Loader2, Image as ImageIcon, Zap, Eye } from 'lucide-react';
import { PlateRecognitionResult, ParkingSpace } from '@/types';

interface Props {
  onRefresh?: () => void;
}

export default function PlateRecognizer({ onRefresh }: Props) {
  const [mode, setMode] = useState<'entry' | 'exit'>('entry');
  const [plateNumber, setPlateNumber] = useState('');
  const [recognizing, setRecognizing] = useState(false);
  const [recognizingResult, setRecognizingResult] = useState<(PlateRecognitionResult & { usedBaiduOcr?: boolean }) | null>(null);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
    space?: ParkingSpace;
    fee?: number;
  } | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 处理图片上传
  const handleImageUpload = async (file: File) => {
    // 检查文件类型
    if (!file.type.startsWith('image/')) {
      alert('请上传图片文件');
      return;
    }

    // 检查文件大小（最大 10MB）
    if (file.size > 10 * 1024 * 1024) {
      alert('图片大小不能超过 10MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target?.result as string;
      setPreviewImage(base64);
      
      // 自动开始百度云 OCR 识别
      await recognizeFromImage(base64);
    };
    reader.readAsDataURL(file);
  };

  // 使用百度云 OCR 识别图片
  const recognizeFromImage = async (imageBase64: string) => {
    setRecognizing(true);
    setRecognizingResult(null);
    
    try {
      console.log('[PlateRecognizer] 发送图片识别请求, 图片大小:', imageBase64.length, '字节');
      const response = await fetch('/api/plate-recognize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageBase64, useSimulation: false }),
      });
      
      const data = await response.json();
      console.log('[PlateRecognizer] 识别响应:', JSON.stringify(data));
      
      if (data.success) {
        setRecognizingResult(data.data);
        setPlateNumber(data.data.plateNumber);
      } else {
        alert('识别失败：' + (data.error || '未知错误'));
      }
    } catch (error) {
      console.error('车牌识别失败:', error);
      alert('识别失败，请重试');
    } finally {
      setRecognizing(false);
    }
  };

  // 模拟识别
  const handleSimulateRecognize = async () => {
    setRecognizing(true);
    setRecognizingResult(null);
    setPreviewImage(null);
    
    try {
      const response = await fetch('/api/plate-recognize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ useSimulation: true }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setRecognizingResult(data.data);
        setPlateNumber(data.data.plateNumber);
      }
    } catch (error) {
      console.error('车牌识别失败:', error);
    } finally {
      setRecognizing(false);
    }
  };

  // 拖拽事件处理
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleImageUpload(file);
    }
  };

  const handleSubmit = async () => {
    if (!plateNumber) {
      setResult({
        success: false,
        message: '请输入或识别车牌号',
      });
      return;
    }

    setProcessing(true);
    setResult(null);

    try {
      const endpoint = mode === 'entry' ? '/api/parking/entry' : '/api/parking/exit';
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plateNumber,
          vehicleInfo: recognizingResult ? {
            color: recognizingResult.vehicleColor,
            vehicleType: recognizingResult.vehicleType,
          } : undefined,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setResult({
          success: true,
          message: data.message,
          space: data.data?.space,
          fee: data.data?.summary?.fee,
        });
        setPlateNumber('');
        setRecognizingResult(null);
        setPreviewImage(null);
        onRefresh?.();
      } else {
        setResult({
          success: false,
          message: data.error || '操作失败',
        });
      }
    } catch (error) {
      setResult({
        success: false,
        message: '网络错误，请重试',
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 车牌识别区域 */}
      <Card className="bg-white/5 backdrop-blur-lg border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Camera className="w-5 h-5" />
            车牌识别
            <Badge className="ml-2 bg-green-500/20 text-green-400 border-green-500/30 text-xs">
              百度云OCR已接入
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 模式切换 */}
          <div className="flex gap-2">
            <Button
              variant={mode === 'entry' ? 'default' : 'outline'}
              className={`flex-1 ${mode === 'entry' ? 'bg-green-500 hover:bg-green-600' : 'bg-white/10 border-white/20 text-white'}`}
              onClick={() => setMode('entry')}
            >
              <Car className="w-4 h-4 mr-2" />
              车辆入场
            </Button>
            <Button
              variant={mode === 'exit' ? 'default' : 'outline'}
              className={`flex-1 ${mode === 'exit' ? 'bg-orange-500 hover:bg-orange-600' : 'bg-white/10 border-white/20 text-white'}`}
              onClick={() => setMode('exit')}
            >
              车辆出场
            </Button>
          </div>

          {/* 图片上传区域 - 主操作区 */}
          <div
            className={`relative rounded-xl border-2 border-dashed transition-all duration-200 ${
              dragOver 
                ? 'border-blue-400 bg-blue-500/10' 
                : previewImage 
                  ? 'border-green-400/50 bg-green-500/5'
                  : 'border-white/20 bg-white/5 hover:border-blue-400/50 hover:bg-blue-500/5'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {previewImage ? (
              <div className="relative">
                <img 
                  src={previewImage} 
                  alt="车牌图片" 
                  className="w-full h-52 object-cover rounded-xl"
                />
                {recognizing && (
                  <div className="absolute inset-0 bg-black/60 rounded-xl flex items-center justify-center">
                    <div className="flex items-center gap-3 text-white">
                      <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
                      <div>
                        <div className="font-semibold">百度云 OCR 识别中...</div>
                        <div className="text-sm text-gray-300">正在调用百度云接口</div>
                      </div>
                    </div>
                  </div>
                )}
                {/* 重新上传按钮 */}
                {!recognizing && (
                  <div className="absolute bottom-2 right-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-black/60 hover:bg-black/80 text-white"
                    >
                      <Upload className="w-3 h-3 mr-1" />
                      重新上传
                    </Button>
                  </div>
                )}
                {/* OCR 标记 */}
                {recognizingResult && (
                  <div className="absolute top-2 left-2">
                    <Badge className={`text-xs ${recognizingResult.usedBaiduOcr ? "bg-green-500/80 text-white" : "bg-yellow-500/80 text-white"}`}>
                      {recognizingResult.usedBaiduOcr ? (
                        <><Zap className="w-3 h-3 mr-1" />百度云OCR</>
                      ) : (
                        <><Eye className="w-3 h-3 mr-1" />模拟识别</>
                      )}
                    </Badge>
                  </div>
                )}
              </div>
            ) : (
              <div 
                className="p-8 text-center cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
                  <Upload className="w-8 h-8 text-blue-400" />
                </div>
                <div className="text-white font-semibold text-lg mb-1">点击上传车牌图片</div>
                <div className="text-gray-400 text-sm mb-3">或将图片拖拽到此处</div>
                <div className="flex items-center justify-center gap-2 text-xs">
                  <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/30">
                    <Zap className="w-3 h-3 mr-1" />
                    自动调用百度云OCR识别
                  </Badge>
                </div>
                <div className="text-gray-500 text-xs mt-2">支持 JPG / PNG / BMP，最大 10MB</div>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  handleImageUpload(file);
                }
              }}
            />
          </div>

          {/* 模拟识别 - 次要操作 */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-white/10"></div>
            <span className="text-gray-500 text-xs">或</span>
            <div className="flex-1 h-px bg-white/10"></div>
          </div>
          <Button
            variant="outline"
            onClick={handleSimulateRecognize}
            disabled={recognizing}
            className="w-full bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-gray-300"
            size="sm"
          >
            {recognizing ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Eye className="w-4 h-4 mr-2" />
            )}
            模拟识别（仅测试用）
          </Button>

          {/* 识别结果 */}
          {recognizingResult && (
            <div className={`p-4 rounded-xl border ${recognizingResult.usedBaiduOcr ? 'bg-green-500/5 border-green-500/30' : 'bg-yellow-500/5 border-yellow-500/30'}`}>
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle className={`w-5 h-5 ${recognizingResult.usedBaiduOcr ? 'text-green-400' : 'text-yellow-400'}`} />
                <span className="text-white font-semibold">识别成功</span>
                <Badge className={recognizingResult.usedBaiduOcr ? "ml-auto bg-green-500/20 text-green-400 border-green-500/30" : "ml-auto bg-yellow-500/20 text-yellow-400 border-yellow-500/30"}>
                  {recognizingResult.usedBaiduOcr ? (
                    <><Zap className="w-3 h-3 mr-1" />百度云OCR</>
                  ) : (
                    <><Eye className="w-3 h-3 mr-1" />模拟识别</>
                  )}
                </Badge>
                <Badge variant="outline" className={`bg-blue-500/20 text-blue-400 border-blue-500/30`}>
                  置信度: {(recognizingResult.confidence * 100).toFixed(0)}%
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-white/5 rounded-lg p-3">
                  <div className="text-gray-400 text-xs mb-1">车牌号</div>
                  <span className="text-white font-mono text-xl font-bold">{recognizingResult.plateNumber}</span>
                </div>
                {recognizingResult.color && (
                  <div className="bg-white/5 rounded-lg p-3">
                    <div className="text-gray-400 text-xs mb-1">车牌颜色</div>
                    <span className="text-white">{recognizingResult.color}</span>
                  </div>
                )}
                {recognizingResult.vehicleColor && (
                  <div className="bg-white/5 rounded-lg p-3">
                    <div className="text-gray-400 text-xs mb-1">车身颜色</div>
                    <span className="text-white">{recognizingResult.vehicleColor}</span>
                  </div>
                )}
                {recognizingResult.vehicleType && (
                  <div className="bg-white/5 rounded-lg p-3">
                    <div className="text-gray-400 text-xs mb-1">车辆类型</div>
                    <span className="text-white">{recognizingResult.vehicleType}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 手动输入 */}
          <div className="space-y-2">
            <label className="text-sm text-gray-400">或手动输入车牌号</label>
            <Input
              value={plateNumber}
              onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
              placeholder="例如: 京A12345"
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-500 text-lg font-mono"
            />
          </div>

          {/* 提交按钮 */}
          <Button
            onClick={handleSubmit}
            disabled={processing || !plateNumber}
            className={`w-full ${mode === 'entry' ? 'bg-green-500 hover:bg-green-600' : 'bg-orange-500 hover:bg-orange-600'}`}
            size="lg"
          >
            {processing ? (
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            ) : (
              <CheckCircle className="w-5 h-5 mr-2" />
            )}
            确认{mode === 'entry' ? '入场' : '出场'}
          </Button>
        </CardContent>
      </Card>

      {/* 结果显示区域 */}
      <Card className="bg-white/5 backdrop-blur-lg border-white/10">
        <CardHeader>
          <CardTitle className="text-white">操作结果</CardTitle>
        </CardHeader>
        <CardContent>
          {result ? (
            <div className={`p-6 rounded-lg ${result.success ? 'bg-green-500/10 border border-green-500/30' : 'bg-red-500/10 border border-red-500/30'}`}>
              <div className="flex items-center gap-3 mb-4">
                {result.success ? (
                  <CheckCircle className="w-8 h-8 text-green-400" />
                ) : (
                  <XCircle className="w-8 h-8 text-red-400" />
                )}
                <div>
                  <div className={`text-xl font-semibold ${result.success ? 'text-green-400' : 'text-red-400'}`}>
                    {result.success ? '操作成功' : '操作失败'}
                  </div>
                  <div className="text-gray-400">{result.message}</div>
                </div>
              </div>
              
              {result.success && result.space && (
                <div className="mt-4 space-y-2 text-white">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400">车位编号:</span>
                    <Badge className="bg-blue-500 text-white">{result.space.spaceNumber}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400">位置:</span>
                    <span>{result.space.floor}层 {result.space.zone}区</span>
                  </div>
                  {result.fee !== undefined && (
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400">停车费用:</span>
                      <span className="text-2xl font-bold text-yellow-400">¥{result.fee}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <Camera className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>请上传车牌图片进行识别</p>
                <p className="text-sm mt-2 text-gray-600">上传图片将自动调用百度云 OCR 识别</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
