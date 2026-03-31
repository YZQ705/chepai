"""
地图服务
支持百度地图和高德地图 API
"""
import requests
from flask import current_app


class MapService:
    """地图引导服务"""
    
    def __init__(self):
        self.api_key = None
        self.map_type = None
    
    def init_app(self, app):
        """初始化应用配置"""
        with app.app_context():
            self.api_key = current_app.config.get('MAP_API_KEY')
            self.map_type = current_app.config.get('MAP_TYPE', 'amap')
    
    def get_navigation_url(self, destination_lat, destination_lng, destination_name='停车场'):
        """
        获取导航 URL
        
        Args:
            destination_lat: 目的地纬度
            destination_lng: 目的地经度
            destination_name: 目的地名称
        
        Returns:
            str: 导航 URL
        """
        if self.map_type == 'amap':
            # 高德地图导航
            return f"https://uri.amap.com/marker?position={destination_lng},{destination_lat}&name={destination_name}&coordinate=wgs84"
        else:
            # 百度地图导航
            return f"http://api.map.baidu.com/direction?destination=latlng:{destination_lat},{destination_lng}|name:{destination_name}&mode=driving"
    
    def geocode(self, address):
        """
        地址转经纬度
        
        Args:
            address: 地址字符串
        
        Returns:
            dict: {'lat': float, 'lng': float}
        """
        try:
            if self.map_type == 'amap':
                url = 'https://restapi.amap.com/v3/geocode/geo'
                params = {
                    'key': self.api_key,
                    'address': address
                }
                response = requests.get(url, params=params)
                result = response.json()
                
                if result.get('status') == '1' and result.get('geocodes'):
                    location = result['geocodes'][0]['location'].split(',')
                    return {
                        'lat': float(location[1]),
                        'lng': float(location[0])
                    }
            else:
                url = 'http://api.map.baidu.com/geocoding/v3/'
                params = {
                    'ak': self.api_key,
                    'address': address,
                    'output': 'json'
                }
                response = requests.get(url, params=params)
                result = response.json()
                
                if result.get('status') == 0:
                    location = result['result']['location']
                    return {
                        'lat': location['lat'],
                        'lng': location['lng']
                    }
            
            return None
            
        except Exception as e:
            print(f"地理编码失败: {str(e)}")
            return None
    
    def reverse_geocode(self, lat, lng):
        """
        经纬度转地址
        
        Args:
            lat: 纬度
            lng: 经度
        
        Returns:
            str: 地址字符串
        """
        try:
            if self.map_type == 'amap':
                url = 'https://restapi.amap.com/v3/geocode/regeo'
                params = {
                    'key': self.api_key,
                    'location': f'{lng},{lat}'
                }
                response = requests.get(url, params=params)
                result = response.json()
                
                if result.get('status') == '1':
                    return result['regeocode']['formatted_address']
            else:
                url = 'http://api.map.baidu.com/reverse_geocoding/v3/'
                params = {
                    'ak': self.api_key,
                    'location': f'{lat},{lng}',
                    'output': 'json'
                }
                response = requests.get(url, params=params)
                result = response.json()
                
                if result.get('status') == 0:
                    return result['result']['formatted_address']
            
            return None
            
        except Exception as e:
            print(f"逆地理编码失败: {str(e)}")
            return None
    
    def get_static_map_url(self, lat, lng, zoom=15, width=400, height=300):
        """
        获取静态地图 URL
        
        Args:
            lat: 纬度
            lng: 经度
            zoom: 缩放级别
            width: 图片宽度
            height: 图片高度
        
        Returns:
            str: 静态地图 URL
        """
        if self.map_type == 'amap':
            return f"https://restapi.amap.com/v3/staticmap?location={lng},{lat}&zoom={zoom}&size={width}*{height}&markers=mid,,A:{lng},{lat}&key={self.api_key}"
        else:
            return f"http://api.map.baidu.com/staticimage/v2?ak={self.api_key}&center={lng},{lat}&width={width}&height={height}&zoom={zoom}&markers={lng},{lat}"
    
    def search_poi(self, keywords, city=None, lat=None, lng=None, radius=3000):
        """
        搜索兴趣点（POI）
        
        Args:
            keywords: 关键词
            city: 城市
            lat: 中心点纬度
            lng: 中心点经度
            radius: 搜索半径（米）
        
        Returns:
            list: POI 列表
        """
        try:
            if self.map_type == 'amap':
                url = 'https://restapi.amap.com/v3/place/text'
                params = {
                    'key': self.api_key,
                    'keywords': keywords,
                    'city': city,
                    'location': f'{lng},{lat}' if lat and lng else None,
                    'radius': radius
                }
                response = requests.get(url, params=params)
                result = response.json()
                
                if result.get('status') == '1':
                    return [{
                        'name': poi['name'],
                        'address': poi.get('address', ''),
                        'lat': float(poi['location'].split(',')[1]),
                        'lng': float(poi['location'].split(',')[0]),
                        'distance': poi.get('distance')
                    } for poi in result.get('pois', [])]
            else:
                url = 'http://api.map.baidu.com/place/v2/search'
                params = {
                    'ak': self.api_key,
                    'query': keywords,
                    'region': city or '全国',
                    'location': f'{lat},{lng}' if lat and lng else None,
                    'radius': radius,
                    'output': 'json'
                }
                response = requests.get(url, params=params)
                result = response.json()
                
                if result.get('status') == 0:
                    return [{
                        'name': poi['name'],
                        'address': poi.get('address', ''),
                        'lat': poi['location']['lat'],
                        'lng': poi['location']['lng'],
                        'distance': poi.get('distance')
                    } for poi in result.get('results', [])]
            
            return []
            
        except Exception as e:
            print(f"POI 搜索失败: {str(e)}")
            return []


# 全局实例
map_service = MapService()
