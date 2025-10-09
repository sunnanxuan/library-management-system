// src/pages/user/add.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  Card, Form, Input, Radio, Button, Space, Typography, message, notification,
} from 'antd';

const { Title } = Typography;

// 读 .env 的 REACT_APP_API_BASE，兜底为本地后端
const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000/api';

type UserForm = {
  account: string;
  name: string;                  // 注意：后端字段是 name（不是 username）
  gender: 'male' | 'female';
  phone?: string;                // 可选
  password: string;
  status: 'enabled' | 'disabled';
  role: 'user' | 'admin';
  remark?: string;
};

const UserAddPage: React.FC = () => {
  const [form] = Form.useForm<UserForm>();
  const [submitting, setSubmitting] = useState(false);

  // ✅ notification 上下文（不加这个有些项目里可能不弹）
  const [api, contextHolder] = notification.useNotification();

  // —— 让白色卡片区域“刚好铺满但不过长”（保持你原来的观感）——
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
    try {
      setSubmitting(true);
      const res = await fetch(`${API_BASE}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (!res.ok) {
        const txt = await res.text();
        let msg = txt;
        try {
          const j = JSON.parse(txt);
          msg = j.error || txt;
        } catch {}
        throw new Error(msg);
      }

      // 解析返回，拿到后端回传的用户名称用于提示
      let createdName = values.name;
      try {
        const data = await res.json();
        createdName = data?.name || values.name;
      } catch {
        // 后端没返回 JSON 也没关系，直接用表单里的 name
      }

      // ✅ 更明显的成功提示（右上角气泡）
      api.success({
        message: '创建成功',
        description: `已创建用户「${createdName}」`,
        placement: 'topRight',
        duration: 2.5,
      });
      // 兜底轻提示（即便 notification 被全局配置关闭也能看到）
      message.success('创建成功');

      form.resetFields();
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
        {/* 🔔 必须渲染在页面里，notification 才能工作 */}
        {contextHolder}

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
            name="name"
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
            label="手机号"
            name="phone"
            rules={[
              {
                pattern: /^1[3-9]\d{9}$/,
                message: '请输入有效的 11 位手机号',
              },
            ]}
            style={{ marginBottom: 10 }}
          >
            <Input placeholder="可选：11 位大陆手机号" />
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

          {/* 可选：备注 */}
          <Form.Item label="备注" name="remark" style={{ marginBottom: 18 }}>
            <Input.TextArea rows={3} placeholder="可以填写一些备注信息（可选）" />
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
