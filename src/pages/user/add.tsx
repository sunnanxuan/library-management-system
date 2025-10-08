// src/pages/user/add.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Card, Form, Input, Radio, Button, Space, Typography, message,
} from 'antd';

const { Title } = Typography;

const LS_KEY = 'users';

type UserStored = {
  id: string;
  account: string;
  username: string;
  status: 'enabled' | 'disabled';
  createdAt: string;
  // 下面这些是“添加页”额外采集的字段，列表页不会用到，但保存在本地
  gender?: 'male' | 'female';
  role?: 'user' | 'admin';
  password?: string;
};

type UserForm = {
  account: string;
  username: string;
  password: string;
  gender: 'male' | 'female';
  status: 'enabled' | 'disabled';
  role: 'user' | 'admin';
};

function readUsers(): UserStored[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as UserStored[]) : [];
  } catch {
    return [];
  }
}
function saveUsers(list: UserStored[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(list));
}

const UserAddPage: React.FC = () => {
  const [form] = Form.useForm<UserForm>();
  const [data, setData] = useState<UserStored[]>(() => readUsers());
  const [submitting, setSubmitting] = useState(false);

  // —— 让白色卡片区域“刚好铺满”但不过长（与其他页面一致）——
  const wrapRef = useRef<HTMLDivElement>(null);
  const [bodyH, setBodyH] = useState<number>(520);
  useEffect(() => {
    const calc = () => {
      const top = wrapRef.current?.getBoundingClientRect().top ?? 0;
      const BOTTOM_GAP = 140; // 越大整体越“短”
      const BASE_MIN = 360;   // 最小高度
      const MAX_H = 560;      // 最大高度
      const computed = Math.floor(window.innerHeight - top - BOTTOM_GAP);
      const h = Math.min(MAX_H, Math.max(BASE_MIN, computed));
      setBodyH(h);
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);
  // ---------------------------------------------------------------

  const onFinish = async (values: UserForm) => {
    // 账号不能重复
    const dup = data.some(d => d.account.trim() === values.account.trim());
    if (dup) {
      message.warning('该账号已存在');
      return;
    }

    const id = String(Date.now());
    const createdAt = new Date().toISOString().slice(0, 10);
    const newUser: UserStored = { id, createdAt, ...values };

    try {
      setSubmitting(true);
      const next = [newUser, ...data];
      setData(next);
      saveUsers(next);
      message.success('创建成功');
      form.resetFields();
      // 如果希望创建后跳回列表：
      // navigate('/user/list');
    } catch (e: any) {
      message.error(`创建失败：${e?.message || e}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div ref={wrapRef}>
      <Card
        title={<Title level={5} style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>用户添加</Title>}
        bodyStyle={{
          paddingTop: 12,
          paddingBottom: 12,
          height: bodyH,        // 固定高度，避免整页滚动
          overflow: 'auto',     // 超出在卡片内部滚动
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Form<UserForm>
          form={form}
          layout="horizontal"
          size="small"
          colon
          labelCol={{ flex: '90px' }}
          wrapperCol={{ span: 20 }}
          onFinish={onFinish}
          style={{ maxWidth: 900, margin: '0 auto', width: '100%' }}
          initialValues={{
            gender: 'male',
            status: 'enabled',
            role: 'user',
          }}
        >
          <Form.Item
            label="账号"
            name="account"
            rules={[{ required: true, message: '请输入账号' }]}
            extra="用于登录的账号"
            style={{ marginBottom: 10 }}
          >
            <Input placeholder="请输入" />
          </Form.Item>

          <Form.Item
            label="名称"
            name="username"
            rules={[{ required: true, message: '请输入名称' }]}
            extra="用于展示的名称"
            style={{ marginBottom: 10 }}
          >
            <Input placeholder="请输入" />
          </Form.Item>

          <Form.Item
            label="性别"
            name="gender"
            style={{ marginBottom: 10 }}
          >
            <Radio.Group>
              <Radio value="male">男</Radio>
              <Radio value="female">女</Radio>
            </Radio.Group>
          </Form.Item>

          <Form.Item
            label="密码"
            name="password"
            rules={[
              { required: true, message: '请输入密码' },
              { min: 6, message: '至少 6 位' },
            ]}
            style={{ marginBottom: 10 }}
          >
            <Input.Password placeholder="请输入" />
          </Form.Item>

          <Form.Item label="状态" name="status" style={{ marginBottom: 10 }}>
            <Radio.Group>
              <Radio value="enabled">启用</Radio>
              <Radio value="disabled">禁用</Radio>
            </Radio.Group>
          </Form.Item>

          <Form.Item label="角色" name="role" style={{ marginBottom: 18 }}>
            <Radio.Group>
              <Radio value="user">用户</Radio>
              <Radio value="admin">管理员</Radio>
            </Radio.Group>
          </Form.Item>

          {/* 提交按钮居中 */}
          <Form.Item label=" " colon={false} style={{ marginBottom: 0 }}>
            <div style={{ textAlign: 'center' }}>
              <Space>
                <Button type="primary" htmlType="submit" loading={submitting}>
                  创建
                </Button>
              </Space>
            </div>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default UserAddPage;
