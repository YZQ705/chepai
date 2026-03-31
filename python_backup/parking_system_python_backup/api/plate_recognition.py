"""
车牌识别 API 路由
"""
from flask import Blueprint, request, jsonify
from services.baidu_ocr import baidu_ocr_service
from utils import save_upload_file

plate_bp = Blueprint('plate', __name__)


@plate_bp.route('/recognize', methods=['POST'])
def recognize_plate():
    """
    车牌识别接口
    
    支持两种方式：
    1. 上传图片文件（multipart/form-data）
    2. 提供图片 URL（application/json）
    
    Returns:
        dict: {
            'success': bool,
            'plate_number': str,
            'color': str,
            'confidence': float,
            'message': str
        }
    """
    try:
        # 方式1：上传图片文件
        if 'image' in request.files:
            file = request.files['image']
            
            if not file.filename:
                return jsonify({'error': '未选择图片文件'}), 400
            
            # 保存图片
            image_path = save_upload_file(file, 'uploads/plates')
            
            # 识别车牌
            result = baidu_ocr_service.recognize_plate_from_file(image_path)
            
            if result['success']:
                result['image_path'] = image_path
            
            return jsonify(result)
        
        # 方式2：图片 URL
        elif request.is_json:
            data = request.get_json()
            image_url = data.get('image_url')
            
            if not image_url:
                return jsonify({'error': '请提供图片 URL'}), 400
            
            # 识别车牌
            result = baidu_ocr_service.recognize_plate(image_url=image_url)
            
            return jsonify(result)
        
        else:
            return jsonify({'error': '请上传图片或提供图片 URL'}), 400
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@plate_bp.route('/recognize/base64', methods=['POST'])
def recognize_plate_base64():
    """
    车牌识别接口（Base64 编码图片）
    
    Args:
        image_base64: Base64 编码的图片数据
    
    Returns:
        dict: 识别结果
    """
    try:
        data = request.get_json()
        image_base64 = data.get('image_base64')
        
        if not image_base64:
            return jsonify({'error': '请提供 Base64 编码的图片'}), 400
        
        import base64
        # 解码 Base64
        image_data = base64.b64decode(image_base64)
        
        # 识别车牌
        result = baidu_ocr_service.recognize_plate(image_data=image_data)
        
        return jsonify(result)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@plate_bp.route('/batch-recognize', methods=['POST'])
def batch_recognize():
    """
    批量车牌识别
    
    Args:
        images: 图片文件列表或 URL 列表
    
    Returns:
        list: 识别结果列表
    """
    try:
        results = []
        
        # 批量上传图片
        if 'images' in request.files:
            files = request.files.getlist('images')
            
            for file in files:
                if file.filename:
                    image_path = save_upload_file(file, 'uploads/plates')
                    result = baidu_ocr_service.recognize_plate_from_file(image_path)
                    result['image_path'] = image_path
                    results.append(result)
        
        # 批量 URL
        elif request.is_json:
            data = request.get_json()
            urls = data.get('image_urls', [])
            
            for url in urls:
                result = baidu_ocr_service.recognize_plate(image_url=url)
                results.append(result)
        
        else:
            return jsonify({'error': '请上传图片或提供图片 URL 列表'}), 400
        
        return jsonify({'results': results, 'total': len(results)})
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
