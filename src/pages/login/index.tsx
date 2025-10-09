// src/pages/login/index.tsx
import React, { useState } from 'react';
import { Button, Input, Form, message, Card, Checkbox, Typography } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { setAuth } from '../../utils/auth';
import 'antd/dist/reset.css';

const { Text } = Typography;

type LoginValues = {
  account: string;     // ← 使用“账号”
  password: string;
  remember?: boolean;
};

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000/api';

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation() as any;

  const onFinish = async (values: LoginValues) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values), // { account, password }
      });
      if (!res.ok) {
        const txt = await res.text();
        try {
          const j = JSON.parse(txt);
          throw new Error(j.error || txt);
        } catch {
          throw new Error(txt);
        }
      }
      const data = await res.json(); // { token, user }
      setAuth(data);

      message.success('登录成功');
      const role = data?.user?.role;
      // 优先跳转回原目标（未授权被拦截时会带上）
      const to = location.state?.from?.pathname;
      if (role === 'admin') {
        navigate(to || '/home', { replace: true });
      } else {
        navigate('/reader', { replace: true });
      }
    } catch (e: any) {
      message.error(e?.message || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'linear-gradient(135deg, #74ABE2, #5563DE)',
        padding: 16,
      }}
    >
      <Card
        title="📚 Library Login"
        style={{ width: 380, borderRadius: 12, boxShadow: '0 6px 20px rgba(0,0,0,0.15)' }}
      >
        <Form<LoginValues>
          layout="vertical"
          onFinish={onFinish}
          initialValues={{ remember: true }}
          disabled={loading}
        >
          <Form.Item
            label="账号"
            name="account"
            rules={[{ required: true, message: '请输入账号' }]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="例如：admin"
              autoComplete="username"
              allowClear
            />
          </Form.Item>

          <Form.Item
            label="密码"
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="••••••"
              autoComplete="current-password"
            />
          </Form.Item>

          <Form.Item name="remember" valuePropName="checked" style={{ marginBottom: 8 }}>
            <Checkbox>记住我</Checkbox>
          </Form.Item>

          <Form.Item style={{ marginTop: 8 }}>
            <Button type="primary" htmlType="submit" block loading={loading} size="large">
              登录
            </Button>
          </Form.Item>

          <Text type="secondary" style={{ display: 'block', textAlign: 'center' }}>
            提示：请用后端已创建的账号密码登录（例如 <b>admin / 你的密码</b>）
          </Text>
        </Form>
      </Card>
    </div>
  );
};

export default LoginPage;
