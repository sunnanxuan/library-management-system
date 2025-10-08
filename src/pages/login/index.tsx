import React, { useState } from 'react';
import { Button, Input, Form, message, Card, Checkbox, Typography } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import 'antd/dist/reset.css';

type LoginValues = {
  email: string;
  password: string;
  remember?: boolean;
};

const { Text } = Typography;

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onFinish = (values: LoginValues) => {
    const { email, password } = values;
    setLoading(true);

    // 模拟异步登录
    setTimeout(() => {
      setLoading(false);
      if (email === 'admin@example.com' && password === '123456') {
        // ✅ 记录登录态（示例用本地存储）
        localStorage.setItem('auth', '1');
        message.success('✅ Login successful!');
        // ✅ 跳转到首页
        navigate('/home', { replace: true });
      } else {
        message.error('❌ Invalid email or password.');
      }
    }, 800);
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
            label="Email"
            name="email"
            rules={[
              { required: true, message: 'Please input your email!' },
              { type: 'email', message: 'Invalid email format!' },
            ]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="admin@example.com"
              autoComplete="email"
              allowClear
            />
          </Form.Item>

          <Form.Item
            label="Password"
            name="password"
            rules={[{ required: true, message: 'Please input your password!' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="123456"
              autoComplete="current-password"
            />
          </Form.Item>

          <Form.Item name="remember" valuePropName="checked" style={{ marginBottom: 8 }}>
            <Checkbox>Remember me</Checkbox>
          </Form.Item>

          <Form.Item style={{ marginTop: 8 }}>
            <Button type="primary" htmlType="submit" block loading={loading} size="large">
              Log In
            </Button>
          </Form.Item>

          <Text type="secondary" style={{ display: 'block', textAlign: 'center' }}>
            Demo: <b>admin@example.com</b> / <b>123456</b>
          </Text>
        </Form>
      </Card>
    </div>
  );
};

export default LoginPage;
