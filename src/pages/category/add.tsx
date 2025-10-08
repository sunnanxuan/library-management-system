// src/pages/category/add.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Card, Form, Input, Select, Button, Space, Typography, message, notification,
} from 'antd';
import { useNavigate } from 'react-router-dom';

const { Title } = Typography;

type Category = {
  id: string;
  name: string;
  level: number;        // 1/2/3
  parent?: string;      // 父级分类名称（可选）
  createdAt: string;    // YYYY-MM-DD
};

type CategoryForm = {
  name: string;
  level: number;
  parent?: string;
};

const LEVEL_OPTIONS = [
  { label: '级别1', value: 1 },
  { label: '级别2', value: 2 },
  { label: '级别3', value: 3 },
];

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000/api';

const CategoryAddPage: React.FC = () => {
  const [form] = Form.useForm<CategoryForm>();
  const [submitting, setSubmitting] = useState(false);
  const [list, setList] = useState<Category[]>([]);
  const navigate = useNavigate();

  // ✅ 关键：挂载 notification 的上下文
  const [api, contextHolder] = notification.useNotification();

  // —— 卡片“刚好铺满但不过长” —— //
  const wrapRef = useRef<HTMLDivElement>(null);
  const [bodyH, setBodyH] = useState<number>(520);
  useEffect(() => {
    const calc = () => {
      const top = wrapRef.current?.getBoundingClientRect().top ?? 0;
      const BOTTOM_GAP = 140;
      const MIN = 360, MAX = 560;
      setBodyH(Math.min(MAX, Math.max(MIN, Math.floor(window.innerHeight - top - BOTTOM_GAP))));
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);

  // 拉取已有分类（供父级选择）
  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_BASE}/categories`);
      if (!res.ok) throw new Error(await res.text());
      const data: Category[] = await res.json();
      setList(data);
    } catch (e: any) {
      message.error(`加载分类失败：${e?.message || e}`);
    }
  };
  useEffect(() => {
    fetchCategories();
  }, []);

  const parentOptions = useMemo(
    () =>
      Array.from(new Set(list.map((d) => d.name).filter(Boolean))).map((n) => ({
        label: n,
        value: n,
      })),
    [list]
  );

  const onFinish = async (values: CategoryForm) => {
    try {
      setSubmitting(true);
      const res = await fetch(`${API_BASE}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (res.status === 409) {
        message.warning('已存在相同名称与级别的分类');
        return;
      }
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `HTTP ${res.status}`);
      }

      // 成功：解析返回（解析失败也不影响提示）
      let created: Category | null = null;
      try { created = await res.json(); } catch {}

      // ✅ 显示成功通知（一定会出现，因为有 contextHolder）
      api.success({
        message: '添加成功',
        description: created
          ? `已添加分类「${created.name}」（级别：${created.level}）`
          : '分类已创建',
        placement: 'topRight',
        duration: 2.5,
        btn: (
          <Button type="link" size="small" onClick={() => navigate('/category/list')}>
            去分类列表
          </Button>
        ),
      });

      // 再补一条轻提示作为兜底（即使 notification 被全局配置禁用）
      message.success('创建成功');

      form.resetFields();
      fetchCategories(); // 刷新父级下拉
    } catch (e: any) {
      message.error(`创建失败：${e?.message || e}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div ref={wrapRef}>
      {/* 一定要渲染在组件里，这样 notification 才能正常显示 */}
      {contextHolder}

      <Card
        title={<Title level={5} style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>分类添加</Title>}
        bodyStyle={{
          paddingTop: 12,
          paddingBottom: 12,
          height: bodyH,
          overflow: 'auto',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Form<CategoryForm>
          form={form}
          layout="horizontal"
          size="small"
          colon
          labelCol={{ flex: '90px' }}
          wrapperCol={{ span: 20 }}
          onFinish={onFinish}
          style={{ maxWidth: 720, margin: '0 auto', width: '100%' }}
        >
          <Form.Item
            label="名称"
            name="name"
            rules={[{ required: true, message: '请输入分类名称' }]}
            style={{ marginBottom: 10 }}
          >
            <Input placeholder="请输入" />
          </Form.Item>

          <Form.Item
            label="级别"
            name="level"
            rules={[{ required: true, message: '请选择级别' }]}
            style={{ marginBottom: 10 }}
          >
            <Select placeholder="请选择" options={LEVEL_OPTIONS} />
          </Form.Item>

          <Form.Item label="所属分类" name="parent" style={{ marginBottom: 16 }}>
            <Select
              allowClear
              placeholder="可选择父级分类（可留空）"
              options={parentOptions}
              showSearch
              optionFilterProp="label"
            />
          </Form.Item>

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

export default CategoryAddPage;
