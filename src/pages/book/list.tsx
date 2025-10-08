// src/pages/book/index.tsx
import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  Card, Form, Input, Select, Space, Button, Table, Typography, Image,
  Popconfirm, message, Drawer, InputNumber, ConfigProvider,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, SearchOutlined, ReloadOutlined } from '@ant-design/icons';

const { Text, Paragraph, Title } = Typography;

// 后端 API 根地址（前端 .env 可配置 REACT_APP_API_BASE）
const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000/api';

type Book = {
  id?: string;           // 后端可能返回 id
  _id?: string;          // 或 _id，这里做兼容
  name: string;
  cover?: string;
  author: string;
  category?: string;
  desc?: string;
  stock: number;
  publishDate?: string;
  createdAt?: string;
};

type Query = { name?: string; author?: string; category?: string };

// 表单的类型（不含 id / createdAt）
type BookForm = {
  name: string;
  author: string;
  category?: string;
  cover?: string;
  desc?: string;
  stock: number;
};

// 分类（只需要名称，后端返回里通常还有 level/parent）
type Category = { name: string; level?: number; parent?: string };

const BookList: React.FC = () => {
  const [form] = Form.useForm<Query>();
  const [query, setQuery] = useState<Query>({});
  const [data, setData] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);

  // 分类选项（从后端取并按名称去重）
  const [catLoading, setCatLoading] = useState(false);
  const [categoryOptions, setCategoryOptions] = useState<{ label: string; value: string }[]>([]);

  // ====== 表格内部滚动高度自适应，避免整页滚动 ======
  const tableWrapRef = useRef<HTMLDivElement>(null);
  const [tableY, setTableY] = useState<number>(420);
  useEffect(() => {
    const BOTTOM_GAP = 140;
    const calc = () => {
      const vh = window.innerHeight;
      const top = tableWrapRef.current?.getBoundingClientRect().top ?? 0;
      const y = Math.max(220, Math.floor(vh - top - BOTTOM_GAP));
      setTableY(y);
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);
  // ===================================================

  // 拉取分类（去重只保留 name）
  const fetchCategories = async () => {
    try {
      setCatLoading(true);
      const res = await fetch(`${API_BASE}/categories`);
      if (!res.ok) throw new Error(await res.text());
      const list: Category[] = await res.json();
      const uniq = Array.from(new Set(list.map(c => c.name))).map(n => ({ label: n, value: n }));
      setCategoryOptions(uniq);
    } catch (e: any) {
      message.error(`分类加载失败：${e?.message || e}`);
    } finally {
      setCatLoading(false);
    }
  };

  // 拉取图书列表
  const fetchBooks = async (q: Query = {}) => {
    try {
      setLoading(true);
      const usp = new URLSearchParams();
      if (q.name) usp.set('name', q.name);
      if (q.author) usp.set('author', q.author);
      if (q.category) usp.set('category', q.category);
      const url = `${API_BASE}/books${usp.toString() ? `?${usp.toString()}` : ''}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(await res.text());
      const list: Book[] = await res.json();
      // 兼容 id / _id
      const normalized = list.map(b => ({ ...b, id: b.id || b._id }) as Book);
      setData(normalized);
    } catch (e: any) {
      message.error(`加载图书失败：${e?.message || e}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
    fetchBooks({});
  }, []);

  // 查询
  const onSearch = () => {
    form.validateFields().then((values) => {
      setQuery(values);
      fetchBooks(values);
    });
  };

  // 清空
  const onReset = () => {
    form.resetFields();
    setQuery({});
    fetchBooks({});
  };

  // 抽屉：添加/编辑
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Book | null>(null);
  const [editForm] = Form.useForm<BookForm>();

  const onAdd = () => {
    setEditing(null);
    editForm.resetFields();
    editForm.setFieldsValue({ stock: 0 });
    setDrawerOpen(true);
  };

  const onEdit = (record: Book) => {
    setEditing(record);
    const { name, author, category, cover, desc, stock } = record;
    editForm.setFieldsValue({
      name,
      author,
      category,
      cover,
      desc,
      stock: typeof stock === 'number' ? stock : 0,
    });
    setDrawerOpen(true);
  };

  const onDelete = async (record: Book) => {
    if (!record.id) return;
    try {
      const res = await fetch(`${API_BASE}/books/${record.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await res.text());
      message.success('已删除');
      fetchBooks(query);
    } catch (e: any) {
      message.error(`删除失败：${e?.message || e}`);
    }
  };

  const onSubmitBook = async () => {
    try {
      const values = await editForm.validateFields();
      if (editing?.id) {
        // 更新
        const res = await fetch(`${API_BASE}/books/${editing.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(values),
        });
        if (!res.ok) throw new Error(await res.text());
        message.success('已保存修改');
      } else {
        // 新增
        const res = await fetch(`${API_BASE}/books`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(values),
        });
        if (!res.ok) throw new Error(await res.text());
        message.success('新增成功');
      }
      setDrawerOpen(false);
      fetchBooks(query); // 刷新当前查询结果
    } catch (e: any) {
      if (e?.errorFields) return; // 表单校验错误
      message.error(`保存失败：${e?.message || e}`);
    }
  };

  const columns: ColumnsType<Book> = [
    {
      title: <span style={{ fontWeight: 700 }}>名称</span>,
      dataIndex: 'name',
      key: 'name',
      width: 200,
      render: (v: string) => <Text strong style={{ fontSize: 12 }}>{v}</Text>,
      sorter: (a, b) => a.name.localeCompare(b.name),
    },
    {
      title: <span style={{ fontWeight: 700 }}>封面</span>,
      dataIndex: 'cover',
      key: 'cover',
      width: 90,
      render: (src?: string) =>
        src ? (
          <Image src={src} width={48} height={48} style={{ objectFit: 'cover', borderRadius: 6 }} preview={false} />
        ) : (
          <Text type="secondary" style={{ fontWeight: 600 }}>—</Text>
        ),
    },
    {
      title: <span style={{ fontWeight: 700 }}>作者</span>,
      dataIndex: 'author',
      key: 'author',
      width: 140,
      render: (v: string) => <span style={{ fontSize: 12, fontWeight: 600 }}>{v}</span>,
      sorter: (a, b) => a.author.localeCompare(b.author),
    },
    {
      title: <span style={{ fontWeight: 700 }}>分类</span>,
      dataIndex: 'category',
      key: 'category',
      width: 120,
      render: (v?: string) =>
        v ? <span style={{ fontSize: 12, fontWeight: 600 }}>{v}</span> : <Text type="secondary" style={{ fontWeight: 600 }}>—</Text>,
      filters: categoryOptions.map(c => ({ text: c.label, value: c.value })),
      onFilter: (val, record) => record.category === (val as string),
    },
    {
      title: <span style={{ fontWeight: 700 }}>描述</span>,
      dataIndex: 'desc',
      key: 'desc',
      ellipsis: { showTitle: false },
      render: (v?: string) =>
        v ? (
          <Paragraph style={{ margin: 0, fontSize: 12, fontWeight: 600 }} ellipsis={{ rows: 2, tooltip: v }}>
            {v}
          </Paragraph>
        ) : (
          <Text type="secondary" style={{ fontWeight: 600 }}>—</Text>
        ),
    },
    {
      title: <span style={{ fontWeight: 700 }}>库存</span>,
      dataIndex: 'stock',
      key: 'stock',
      width: 100,
      render: (v: number) => <span style={{ fontSize: 12, fontWeight: 600 }}>{v}</span>,
      sorter: (a, b) => (a.stock || 0) - (b.stock || 0),
    },
    {
      title: <span style={{ fontWeight: 700 }}>创建时间</span>,
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 140,
      render: (v?: string) => <span style={{ fontSize: 12, fontWeight: 600 }}>{v || '—'}</span>,
      sorter: (a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''),
    },
    {
      title: <span style={{ fontWeight: 700 }}>操作</span>,
      key: 'actions',
      width: 160,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" style={{ fontWeight: 600 }} onClick={() => onEdit(record)}>
            编辑
          </Button>
          <Popconfirm title="确认删除该图书？" onConfirm={() => onDelete(record)}>
            <Button type="link" size="small" danger style={{ fontWeight: 600 }}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
      fixed: 'right',
    },
  ];

  return (
    <Card
      title={
        <Title level={5} style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>
          图书列表
        </Title>
      }
      extra={
        <Button type="primary" size="small" icon={<PlusOutlined />} onClick={onAdd} style={{ fontWeight: 600 }}>
          添加
        </Button>
      }
      bodyStyle={{ paddingTop: 12, paddingBottom: 8 }}
    >
      {/* 筛选区 */}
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
        <Form.Item name="author" label={<span style={{ fontWeight: 600 }}>作者</span>}>
          <Input allowClear placeholder="请输入" style={{ width: 220, fontWeight: 600 }} />
        </Form.Item>
        <Form.Item name="category" label={<span style={{ fontWeight: 600 }}>分类</span>}>
          <Select
            allowClear
            placeholder="请选择"
            options={categoryOptions}
            loading={catLoading}
            style={{ width: 200, fontWeight: 600 }}
          />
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

      {/* 表格区域（内部滚动 + 自适应高度） */}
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
          <Table<Book>
            rowKey={(r) => r.id || r._id!}
            columns={columns}
            dataSource={data}
            loading={loading}
            pagination={{ pageSize: 10, showSizeChanger: false, size: 'small', style: { marginTop: 8 } }}
            scroll={{ x: 980, y: tableY }}
            sticky
            size="small"
          />
        </ConfigProvider>
      </div>

      {/* 添加/编辑 抽屉（调用后端保存） */}
      <Drawer
        title={editing ? '编辑图书' : '添加图书'}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={520}
        destroyOnClose
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>取消</Button>
            <Button type="primary" onClick={onSubmitBook}>保存</Button>
          </Space>
        }
      >
        <Form<BookForm> layout="vertical" form={editForm}>
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="如：重构" />
          </Form.Item>
          <Form.Item name="author" label="作者" rules={[{ required: true, message: '请输入作者' }]}>
            <Input placeholder="如：Martin Fowler" />
          </Form.Item>
          <Form.Item name="category" label="分类">
            <Select
              allowClear
              placeholder="请选择分类"
              options={categoryOptions}
              loading={catLoading}
            />
          </Form.Item>
          <Form.Item name="cover" label="封面地址">
            <Input placeholder="图片 URL" />
          </Form.Item>
          <Form.Item name="desc" label="描述">
            <Input.TextArea rows={4} placeholder="简介/备注" />
          </Form.Item>
          <Form.Item name="stock" label="库存" rules={[{ required: true, message: '请输入库存' }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Drawer>
    </Card>
  );
};

export default BookList;
