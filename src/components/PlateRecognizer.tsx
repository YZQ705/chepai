'use client';

import { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Camera, Upload, CheckCircle, XCircle, Car, Loader2, Image as ImageIcon } from 'lucide-react';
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
      
      // 自动开始识别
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
            <Badge className="ml-2 bg-green-500/20 text-green-400 border-green-500/30">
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

          {/* 图片预览 */}
          {previewImage && (
            <div className="relative rounded-lg overflow-hidden border border-white/20">
              <img 
                src={previewImage} 
                alt="车牌图片" 
                className="w-full h-48 object-cover"
              />
              {recognizing && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <div className="flex items-center gap-2 text-white">
                    <Loader2 className="w-6 h-6 animate-spin" />
                    <span>百度云识别中...</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 上传和模拟按钮 */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={() => fileInputRef.current?.click()}
              disabled={recognizing}
              className="bg-blue-500 hover:bg-blue-600"
            >
              {recognizing ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Upload className="w-4 h-4 mr-2" />
              )}
              上传图片识别
            </Button>
            <Button
              variant="outline"
              onClick={handleSimulateRecognize}
              disabled={recognizing}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            >
              <ImageIcon className="w-4 h-4 mr-2" />
              模拟识别
            </Button>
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

          {/* 识别结果 */}
          {recognizingResult && (
            <div className="p-4 rounded-lg bg-white/10 border border-white/20">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="w-5 h-5 text-green-400" />
                <span className="text-white font-semibold">识别成功</span>
                <Badge className={recognizingResult.usedBaiduOcr ? "ml-auto bg-green-500/20 text-green-400 border-green-500/30" : "ml-auto bg-yellow-500/20 text-yellow-400 border-yellow-500/30"}>
                  {recognizingResult.usedBaiduOcr ? '百度云OCR' : '模拟识别'}
                </Badge>
                <Badge variant="outline" className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                  置信度: {(recognizingResult.confidence * 100).toFixed(0)}%
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-gray-400">车牌号:</span>
                  <span className="ml-2 text-white font-mono text-lg">{recognizingResult.plateNumber}</span>
                </div>
                {recognizingResult.color && (
                  <div>
                    <span className="text-gray-400">车牌颜色:</span>
                    <span className="ml-2 text-white">{recognizingResult.color}</span>
                  </div>
                )}
                {recognizingResult.vehicleColor && (
                  <div>
                    <span className="text-gray-400">车身颜色:</span>
                    <span className="ml-2 text-white">{recognizingResult.vehicleColor}</span>
                  </div>
                )}
                {recognizingResult.vehicleType && (
                  <div>
                    <span className="text-gray-400">车辆类型:</span>
                    <span className="ml-2 text-white">{recognizingResult.vehicleType}</span>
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
                <p>请上传车牌图片或使用模拟识别</p>
                <p className="text-sm mt-2 text-gray-600">支持百度云 OCR 真实识别</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
