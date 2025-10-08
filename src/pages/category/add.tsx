// src/pages/category/add.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Card, Form, Input, Select, Button, Space, Typography, message,
} from 'antd';

const { Title } = Typography;

const LS_KEY = 'categories';

type Category = {
  id: string;
  name: string;
  level: number;        // 1/2/3
  parent?: string;      // 父级分类名称（可选）
  createdAt: string;    // YYYY-MM-DD
};

type CategoryForm = Omit<Category, 'id' | 'createdAt'>;

// 读取本地分类
function readCategories(): Category[] {
  const raw = localStorage.getItem(LS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Category[];
  } catch {
    return [];
  }
}

// 保存本地分类
function saveCategories(list: Category[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(list));
}

const LEVEL_OPTIONS = [
  { label: '级别1', value: 1 },
  { label: '级别2', value: 2 },
  { label: '级别3', value: 3 },
];

const CategoryAddPage: React.FC = () => {
  const [form] = Form.useForm<CategoryForm>();
  const [data, setData] = useState<Category[]>(() => readCategories());
  const [submitting, setSubmitting] = useState(false);

  // 父级下拉（由现有分类名称去重生成）
  const parentOptions = useMemo(
    () =>
      Array.from(new Set(data.map(d => d.name).filter(Boolean)))
        .map(n => ({ label: n, value: n })),
    [data]
  );

  // —— 让白色卡片区域看起来“刚好铺满”但不过长（可按需微调）——
  const wrapRef = useRef<HTMLDivElement>(null);
  const [bodyH, setBodyH] = useState<number>(520);
  useEffect(() => {
    const calc = () => {
      const top = wrapRef.current?.getBoundingClientRect().top ?? 0;
      const BOTTOM_GAP = 140;    // 越大页面越“短”
      const BASE_MIN   = 360;    // 最小高度
      const MAX_H      = 560;    // 最大高度，避免过长
      const computed = Math.floor(window.innerHeight - top - BOTTOM_GAP);
      const h = Math.min(MAX_H, Math.max(BASE_MIN, computed));
      setBodyH(h);
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);

  // 提交
  const onFinish = async (values: CategoryForm) => {
    // 简单去重（名称 + 级别）
    const duplicated = data.some(
      d => d.name.trim() === values.name.trim() && d.level === values.level
    );
    if (duplicated) {
      message.warning('已存在相同名称与级别的分类');
      return;
    }

    const id = String(Date.now());
    const createdAt = new Date().toISOString().slice(0, 10);
    const newCat: Category = { id, createdAt, ...values };

    try {
      setSubmitting(true);
      const next = [newCat, ...data];
      setData(next);
      saveCategories(next);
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
        title={<Title level={5} style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>分类添加</Title>}
        bodyStyle={{
          paddingTop: 12,
          paddingBottom: 12,
          height: bodyH,          // 固定高度，避免整页滚动
          overflow: 'auto',       // 内容多时在卡片内部滚动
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

          <Form.Item
            label="所属分类"
            name="parent"
            style={{ marginBottom: 16 }}
          >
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
// 