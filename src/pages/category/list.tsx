// src/pages/category/index.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Card, Form, Input, Select, Space, Button, Table, Typography, Tag,
  Popconfirm, message, Drawer, ConfigProvider,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, SearchOutlined, ReloadOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

// 优先读取 .env 的 REACT_APP_API_BASE，兜底到本地 4000 端口
const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000/api';

type Category = {
  id: string;
  name: string;
  level: number;       // 1/2/3
  parent?: string;     // 所属分类
  createdAt: string;   // YYYY-MM-DD
};

type CategoryForm = Omit<Category, 'id' | 'createdAt'>;
type Query = { name?: string; level?: number; parent?: string };

const LEVEL_OPTIONS = [
  { label: '级别1', value: 1 },
  { label: '级别2', value: 2 },
  { label: '级别3', value: 3 },
];

const CategoryListPage: React.FC = () => {
  // 数据
  const [data, setData] = useState<Category[]>([]);
  const [tableLoading, setTableLoading] = useState(false);

  // 查询
  const [form] = Form.useForm<Query>();
  const [query, setQuery] = useState<Query>({});

  // 抽屉（新增 / 编辑）
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [editForm] = Form.useForm<CategoryForm>();
  const [saving, setSaving] = useState(false);

  // ====== 表格内部滚动，高度自适应（避免整页滚动） ======
  const tableWrapRef = useRef<HTMLDivElement>(null);
  const [tableY, setTableY] = useState<number>(420);
  useEffect(() => {
    const BOTTOM_GAP = 140;
    const calc = () => {
      const top = tableWrapRef.current?.getBoundingClientRect().top ?? 0;
      const vh = window.innerHeight;
      const y = Math.max(260, Math.floor(vh - top - BOTTOM_GAP));
      setTableY(y);
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);
  // =====================================================================

  // 所属分类下拉（由当前数据生成）
  const parentOptions = useMemo(
    () =>
      Array.from(new Set(data.map((d) => d.parent).filter(Boolean) as string[])).map((n) => ({
        label: n,
        value: n,
      })),
    [data]
  );

  // 从后端取列表（支持服务端过滤）
  const fetchList = async (q: Query = query) => {
    try {
      setTableLoading(true);
      const params = new URLSearchParams();
      if (q.name) params.set('name', q.name);
      if (q.level) params.set('level', String(q.level));
      if (q.parent) params.set('parent', q.parent);
      const url = `${API_BASE}/categories${params.toString() ? `?${params.toString()}` : ''}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error(await res.text());
      const list: Category[] = await res.json();
      setData(list);
    } catch (e: any) {
      message.error(`加载分类失败：${e?.message || e}`);
    } finally {
      setTableLoading(false);
    }
  };

  useEffect(() => {
    fetchList({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 事件
  const onSearch = () => {
    form.validateFields().then((v) => {
      setQuery(v);
      fetchList(v);
    });
  };
  const onReset = () => {
    form.resetFields();
    setQuery({});
    fetchList({});
  };

  const onAdd = () => {
    setEditing(null);
    editForm.resetFields();
    setDrawerOpen(true);
  };
  const onEdit = (record: Category) => {
    setEditing(record);
    editForm.setFieldsValue({
      name: record.name,
      level: record.level,
      parent: record.parent,
    });
    setDrawerOpen(true);
  };
  const onDelete = async (record: Category) => {
    try {
      const res = await fetch(`${API_BASE}/categories/${record.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await res.text());
      message.success('已删除');
      fetchList(); // 刷新
    } catch (e: any) {
      message.error(`删除失败：${e?.message || e}`);
    }
  };

  const onSubmit = async () => {
    try {
      const values = await editForm.validateFields();
      setSaving(true);

      if (editing) {
        // 更新
        const res = await fetch(`${API_BASE}/categories/${editing.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(values),
        });
        if (res.status === 409) {
          message.warning('已存在相同名称与级别的分类');
          return;
        }
        if (!res.ok) throw new Error(await res.text());
        message.success('已保存修改');
      } else {
        // 新增
        const res = await fetch(`${API_BASE}/categories`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(values),
        });
        if (res.status === 409) {
          message.warning('已存在相同名称与级别的分类');
          return;
        }
        if (!res.ok) throw new Error(await res.text());
        message.success('新增成功');
      }

      setDrawerOpen(false);
      fetchList(); // 刷新列表
    } catch (e: any) {
      if (e?.errorFields) return; // 表单校验未通过
      message.error(`保存失败：${e?.message || e}`);
    } finally {
      setSaving(false);
    }
  };

  // 列
  const columns: ColumnsType<Category> = [
    {
      title: <span style={{ fontWeight: 700 }}>名称</span>,
      dataIndex: 'name',
      key: 'name',
      width: 240,
      render: (v: string) => <Text strong style={{ fontSize: 12 }}>{v}</Text>,
      sorter: (a, b) => a.name.localeCompare(b.name),
    },
    {
      title: <span style={{ fontWeight: 700 }}>级别</span>,
      dataIndex: 'level',
      key: 'level',
      width: 120,
      render: (lv: number) => (
        <Tag color="green" style={{ fontSize: 12, paddingInline: 8 }}>{`级别${lv}`}</Tag>
      ),
      filters: LEVEL_OPTIONS.map((o) => ({ text: o.label, value: o.value })),
      onFilter: (val, rec) => rec.level === Number(val),
      sorter: (a, b) => a.level - b.level,
    },
    {
      title: <span style={{ fontWeight: 700 }}>所属分类</span>,
      dataIndex: 'parent',
      key: 'parent',
      width: 260,
      render: (v?: string) =>
        v ? (
          <span style={{ fontSize: 12, fontWeight: 600 }}>{v}</span>
        ) : (
          <Text type="secondary" style={{ fontWeight: 600 }}>—</Text>
        ),
      filters: parentOptions.map((o) => ({ text: o.label, value: o.value })),
      onFilter: (val, rec) => rec.parent === val,
    },
    {
      title: <span style={{ fontWeight: 700 }}>创建时间</span>,
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 140,
      render: (v: string) => <span style={{ fontSize: 12, fontWeight: 600 }}>{v}</span>,
      sorter: (a, b) => a.createdAt.localeCompare(b.createdAt),
    },
    {
      title: <span style={{ fontWeight: 700 }}>操作</span>,
      key: 'actions',
      width: 140,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" style={{ fontWeight: 600 }} onClick={() => onEdit(record)}>
            编辑
          </Button>
          <Popconfirm title="确认删除该分类？" onConfirm={() => onDelete(record)}>
            <Button type="link" size="small" danger style={{ fontWeight: 600 }}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card
      title={<Title level={5} style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>分类列表</Title>}
      extra={
        <Button type="primary" size="small" icon={<PlusOutlined />} onClick={onAdd} style={{ fontWeight: 600 }}>
          添加
        </Button>
      }
      bodyStyle={{ paddingTop: 12, paddingBottom: 8 }}
    >
      {/* 筛选区（小号 + 加粗） */}
      <Form<Query>
        form={form}
        layout="inline"
        size="small"
        onFinish={onSearch}
        style={{ marginBottom: 8, display: 'flex', flexWrap: 'wrap', gap: 12 }}
      >
        <Form.Item name="name" label={<span style={{ fontWeight: 600 }}>名称</span>}>
          <Input allowClear placeholder="请输入" style={{ width: 220, fontWeight: 600 }} />
        </Form.Item>
        <Form.Item name="level" label={<span style={{ fontWeight: 600 }}>级别</span>}>
          <Select allowClear placeholder="请选择" options={LEVEL_OPTIONS} style={{ width: 160, fontWeight: 600 }} />
        </Form.Item>
        <Form.Item name="parent" label={<span style={{ fontWeight: 600 }}>所属分类</span>}>
          <Select allowClear placeholder="请选择" options={parentOptions} style={{ width: 220, fontWeight: 600 }} />
        </Form.Item>
        <Form.Item>
          <Space>
            <Button
              type="primary"
              size="small"
              htmlType="submit"
              icon={<SearchOutlined />}
              style={{ fontWeight: 600 }}
              loading={tableLoading}
            >
              搜索
            </Button>
            <Button size="small" onClick={onReset} icon={<ReloadOutlined />} style={{ fontWeight: 600 }}>
              清空
            </Button>
          </Space>
        </Form.Item>
      </Form>

      {/* 表格（内部滚动，自适应高度） */}
      <div ref={tableWrapRef}>
        <ConfigProvider
          theme={{
            token: { fontWeightStrong: 700 },
            components: {
              Table: { fontSize: 12 },
              Typography: { fontSize: 12 },
              Button: { fontSize: 12, controlHeight: 24 },
              Pagination: { fontSize: 12, itemSize: 24 },
            },
          }}
        >
          <Table<Category>
            rowKey="id"
            columns={columns}
            dataSource={data}
            loading={tableLoading}
            pagination={{ pageSize: 10, showSizeChanger: false, size: 'small', style: { marginTop: 8 } }}
            scroll={{ x: 980, y: tableY }} // ← 只在表格内部滚动
            sticky
            size="small"
          />
        </ConfigProvider>
      </div>

      {/* 新增/编辑 抽屉（保存走后端） */}
      <Drawer
        title={editing ? '编辑分类' : '新增分类'}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={520}
        destroyOnClose
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>取消</Button>
            <Button type="primary" loading={saving} onClick={onSubmit}>
              保存
            </Button>
          </Space>
        }
      >
        <Form<CategoryForm> layout="vertical" form={editForm}>
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="请输入分类名称" />
          </Form.Item>
          <Form.Item name="level" label="级别" rules={[{ required: true, message: '请选择级别' }]}>
            <Select placeholder="请选择级别" options={LEVEL_OPTIONS} />
          </Form.Item>
          <Form.Item name="parent" label="所属分类">
            <Select allowClear placeholder="请选择父级分类" options={parentOptions} />
          </Form.Item>
        </Form>
      </Drawer>
    </Card>
  );
};

export default CategoryListPage;
