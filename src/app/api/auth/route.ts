import { NextRequest, NextResponse } from 'next/server';
import { dataStore } from '@/lib/store';
import { ApiResponse, User } from '@/types';

// 用户登录
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      const response: ApiResponse = {
        success: false,
        error: '用户名和密码不能为空',
      };
      return NextResponse.json(response, { status: 400 });
    }

    const user = dataStore.validateUser(username, password);
    
    if (!user) {
      const response: ApiResponse = {
        success: false,
        error: '用户名或密码错误',
      };
      return NextResponse.json(response, { status: 401 });
    }

    // 返回用户信息（不包含密码）
    const userWithoutPassword: Omit<User, 'password'> = {
      id: user.id,
      username: user.username,
      role: user.role,
      name: user.name,
      phone: user.phone,
      email: user.email,
      isActive: user.isActive,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    const response: ApiResponse<{
      user: Omit<User, 'password'>;
      token: string; // 模拟 token
    }> = {
      success: true,
      data: {
        user: userWithoutPassword,
        token: `mock-token-${user.id}-${Date.now()}`, // 实际应用中应使用 JWT
      },
      message: '登录成功',
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('登录错误:', error);
    
    const response: ApiResponse = {
      success: false,
      error: '登录失败',
    };

    return NextResponse.json(response, { status: 500 });
  }
}

// 获取当前用户信息
export async function GET(request: NextRequest) {
  try {
    // 从请求头获取 token（简化处理）
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader) {
      const response: ApiResponse = {
        success: false,
        error: '未授权',
      };
      return NextResponse.json(response, { status: 401 });
    }

    // 模拟获取用户信息
    // 实际应用中应该验证 token 并从数据库获取用户信息
    const adminUser = dataStore.getUsers().find(u => u.role === 'admin');
    
    if (!adminUser) {
      const response: ApiResponse = {
        success: false,
        error: '用户不存在',
      };
      return NextResponse.json(response, { status: 404 });
    }

    const userWithoutPassword: Omit<User, 'password'> = {
      id: adminUser.id,
      username: adminUser.username,
      role: adminUser.role,
      name: adminUser.name,
      phone: adminUser.phone,
      email: adminUser.email,
      isActive: adminUser.isActive,
      lastLoginAt: adminUser.lastLoginAt,
      createdAt: adminUser.createdAt,
      updatedAt: adminUser.updatedAt,
    };

    const response: ApiResponse<Omit<User, 'password'>> = {
      success: true,
      data: userWithoutPassword,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('获取用户信息错误:', error);
    
    const response: ApiResponse = {
      success: false,
      error: '获取用户信息失败',
    };

    return NextResponse.json(response, { status: 500 });
  }
}
