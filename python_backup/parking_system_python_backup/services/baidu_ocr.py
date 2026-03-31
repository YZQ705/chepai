"""
百度云车牌识别服务
API 文档：https://cloud.baidu.com/doc/OCR/s/1k3h7y3db
"""
import base64
import requests
from datetime import datetime
from flask import current_app


class BaiduOCRService:
    """百度 OCR 车牌识别服务"""
    
    def __init__(self):
        self.api_key = None
        self.secret_key = None
        self.access_token = None
        self.token_expire_time = None
    
    def init_app(self, app):
        """初始化应用配置"""
        with app.app_context():
            self.api_key = current_app.config.get('BAIDU_OCR_API_KEY')
            self.secret_key = current_app.config.get('BAIDU_OCR_SECRET_KEY')
    
    def get_access_token(self):
        """获取百度 API Access Token"""
        # 如果 token 存在且未过期，直接返回
        if self.access_token and self.token_expire_time:
            if datetime.now() < self.token_expire_time:
                return self.access_token
        
        # 请求新的 token
        url = 'https://aip.baidubce.com/oauth/2.0/token'
        params = {
            'grant_type': 'client_credentials',
            'client_id': self.api_key,
            'client_secret': self.secret_key
        }
        
        try:
            response = requests.post(url, params=params)
            result = response.json()
            
            if 'access_token' in result:
                self.access_token = result['access_token']
                # token 有效期 30 天，提前 1 小时过期
                expires_in = result.get('expires_in', 2592000)
                self.token_expire_time = datetime.now() + timedelta(seconds=expires_in - 3600)
                return self.access_token
            else:
                raise Exception(f"获取 access_token 失败: {result.get('error_description', '未知错误')}")
        except Exception as e:
            raise Exception(f"百度 OCR 认证失败: {str(e)}")
    
    def recognize_plate(self, image_data=None, image_url=None):
        """
        识别车牌号码
        
        Args:
            image_data: 图片二进制数据
            image_url: 图片 URL
        
        Returns:
            dict: {
                'success': bool,
                'plate_number': str,  # 车牌号
                'color': str,  # 车牌颜色
                'confidence': float,  # 置信度
                'message': str
            }
        """
        try:
            # 获取 access token
            access_token = self.get_access_token()
            
            # 构建请求 URL
            url = f'https://aip.baidubce.com/rest/2.0/ocr/v1/license_plate?access_token={access_token}'
            
            # 准备请求数据
            if image_data:
                # 图片二进制数据转 base64
                image_base64 = base64.b64encode(image_data).decode('utf-8')
                data = {'image': image_base64}
            elif image_url:
                data = {'url': image_url}
            else:
                return {
                    'success': False,
                    'message': '请提供图片数据或图片 URL'
                }
            
            # 发送请求
            headers = {'Content-Type': 'application/x-www-form-urlencoded'}
            response = requests.post(url, data=data, headers=headers)
            result = response.json()
            
            # 解析结果
            if 'words_result' in result:
                plate_info = result['words_result']
                return {
                    'success': True,
                    'plate_number': plate_info.get('number', ''),
                    'color': plate_info.get('color', ''),
                    'confidence': float(result.get('words_result_num', 0)) / 100 if result.get('words_result_num') else 0.0,
                    'message': '识别成功'
                }
            else:
                error_msg = result.get('error_msg', '识别失败')
                return {
                    'success': False,
                    'message': error_msg
                }
                
        except Exception as e:
            return {
                'success': False,
                'message': f'车牌识别异常: {str(e)}'
            }
    
    def recognize_plate_from_file(self, file_path):
        """
        从文件识别车牌
        
        Args:
            file_path: 图片文件路径
        
        Returns:
            dict: 识别结果
        """
        try:
            with open(file_path, 'rb') as f:
                image_data = f.read()
            return self.recognize_plate(image_data=image_data)
        except Exception as e:
            return {
                'success': False,
                'message': f'读取图片失败: {str(e)}'
            }


# 全局实例
baidu_ocr_service = BaiduOCRService()


from datetime import timedelta
