// src/pages/category/index.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Card, Form, Input, Select, Space, Button, Table, Typography, Tag,
  Popconfirm, message, Drawer, ConfigProvider
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, SearchOutlined, ReloadOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;
const LS_KEY = 'categories';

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

// 演示数据
const seed: Category[] = [
  { id: '1',  name: '主线分处北北', level: 1, parent: '经常叙及而变', createdAt: '2023-04-13' },
  { id: '2',  name: '定马义丹常',   level: 1, parent: '警整影引据会', createdAt: '2023-04-13' },
  { id: '3',  name: '月有春有果收', level: 2, parent: '点词研究会',   createdAt: '2023-04-13' },
  { id: '4',  name: '或十幸管寒',   level: 2, parent: '布列调查周',   createdAt: '2023-04-13' },
  { id: '5',  name: '党视名花且',   level: 1, parent: '口庄法迹的',   createdAt: '2023-04-13' },
  { id: '6',  name: '其长之及',     level: 3, parent: '规臣有参考',   createdAt: '2023-04-13' },
  { id: '7',  name: '值明状总',     level: 2, parent: '业务需所证',   createdAt: '2023-04-13' },
  { id: '8',  name: '层臣义劳卸于', level: 3, parent: '了资讯之内',   createdAt: '2023-04-13' },
  { id: '9',  name: '根赶步而划立', level: 1, parent: '却予群相极盛', createdAt: '2023-04-13' },
  { id: '10', name: '罗气飞佩你',   level: 2, parent: '倚鲁自伐',     createdAt: '2023-04-13' },
];

const CategoryListPage: React.FC = () => {
  // 数据（localStorage 持久化）
  const [data, setData] = useState<Category[]>(() => {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as Category[]) : seed;
  });
  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  }, [data]);

  // 查询
  const [form] = Form.useForm<Query>();
  const [query, setQuery] = useState<Query>({});
  const [loading, setLoading] = useState(false);

  // 抽屉（新增 / 编辑）
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [editForm] = Form.useForm<CategoryForm>();

  // ====== 像图书列表一样：表格内部滚动，高度自适应（避免整页滚动） ======
  const tableWrapRef = useRef<HTMLDivElement>(null);
  const [tableY, setTableY] = useState<number>(420);
  useEffect(() => {
    const BOTTOM_GAP = 140; // 分页 + 卡片内边距 + 安全余量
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

  // 所属分类下拉（由现有数据生成）
  const parentOptions = useMemo(
    () => Array.from(new Set(data.map(d => d.parent).filter(Boolean) as string[]))
      .map(n => ({ label: n, value: n })),
    [data]
  );

  // 过滤
  const filtered = useMemo(() => {
    const nameQ = (query.name ?? '').trim().toLowerCase();
    const levelQ = query.level;
    const parentQ = query.parent ?? '';
    return data.filter(d => {
      const byName = !nameQ || d.name.toLowerCase().includes(nameQ);
      const byLevel = !levelQ || d.level === levelQ;
      const byParent = !parentQ || d.parent === parentQ;
      return byName && byLevel && byParent;
    });
  }, [data, query]);

  // 事件
  const onSearch = () => {
    form.validateFields().then(v => {
      setLoading(true);
      setQuery(v);
      setTimeout(() => setLoading(false), 300);
    });
  };
  const onReset = () => {
    form.resetFields();
    setQuery({});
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
  const onDelete = (record: Category) => {
    setData(prev => prev.filter(d => d.id !== record.id));
    message.success('已删除');
  };

  const onSubmit = () => {
    editForm.validateFields().then((values: CategoryForm) => {
      if (editing) {
        setData(prev => prev.map(d => d.id === editing.id ? { ...d, ...values } : d));
        message.success('已保存修改');
      } else {
        const id = String(Date.now());
        const createdAt = new Date().toISOString().slice(0, 10);
        const newCat: Category = { id, createdAt, ...values };
        setData(prev => [newCat, ...prev]);
        message.success('新增成功');
      }
      setDrawerOpen(false);
    });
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
      render: (lv: number) => <Tag color="green" style={{ fontSize: 12, paddingInline: 8 }}>{`级别${lv}`}</Tag>,
      filters: LEVEL_OPTIONS.map(o => ({ text: o.label, value: o.value })),
      onFilter: (val, rec) => rec.level === Number(val),
      sorter: (a, b) => a.level - b.level,
    },
    {
      title: <span style={{ fontWeight: 700 }}>所属分类</span>,
      dataIndex: 'parent',
      key: 'parent',
      width: 260,
      render: (v?: string) => v ? <span style={{ fontSize: 12, fontWeight: 600 }}>{v}</span> : <Text type="secondary" style={{ fontWeight: 600 }}>—</Text>,
      filters: parentOptions.map(o => ({ text: o.label, value: o.value })),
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
          <Button type="link" size="small" style={{ fontWeight: 600 }} onClick={() => onEdit(record)}>编辑</Button>
          <Popconfirm title="确认删除该分类？" onConfirm={() => onDelete(record)}>
            <Button type="link" size="small" danger style={{ fontWeight: 600 }}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card
      title={<Title level={5} style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>分类列表</Title>}
      extra={<Button type="primary" size="small" icon={<PlusOutlined />} onClick={onAdd} style={{ fontWeight: 600 }}>添加</Button>}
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
            <Button type="primary" size="small" htmlType="submit" icon={<SearchOutlined />} loading={loading} style={{ fontWeight: 600 }}>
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
            dataSource={filtered}
            loading={loading}
            pagination={{ pageSize: 10, showSizeChanger: false, size: 'small', style: { marginTop: 8 } }}
            scroll={{ x: 980, y: tableY }}  // ← 只在表格内部滚动
            sticky
            size="small"
          />
        </ConfigProvider>
      </div>

      {/* 新增/编辑 抽屉 */}
      <Drawer
        title={editing ? '编辑分类' : '新增分类'}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={520}
        destroyOnClose
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>取消</Button>
            <Button type="primary" onClick={onSubmit}>保存</Button>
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
