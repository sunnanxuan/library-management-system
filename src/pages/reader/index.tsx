// src/pages/reader/index.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card, Form, Input, Select, Space, Button, Table, Typography, Image, message, ConfigProvider } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { SearchOutlined, ReloadOutlined } from '@ant-design/icons';

const { Text, Paragraph, Title } = Typography;
const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000/api';

type Book = {
  id?: string; _id?: string;
  name: string;
  author: string;
  category?: string;
  cover?: string;
  desc?: string;
  stock?: number;
};

type Query = { name?: string; author?: string; category?: string };
type Category = { name: string };

const ReaderBookList: React.FC = () => {
  const [form] = Form.useForm<Query>();
  const [query, setQuery] = useState<Query>({});
  const [data, setData] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);

  // 分类选项
  const [catLoading, setCatLoading] = useState(false);
  const [categoryOptions, setCategoryOptions] = useState<{ label: string; value: string }[]>([]);

  // 表格自适应滚动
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
      setData(list.map(b => ({ ...b, id: b.id || (b as any)._id })));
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

  const onSearch = () => {
    form.validateFields().then((values) => {
      setQuery(values);
      fetchBooks(values);
    });
  };
  const onReset = () => {
    form.resetFields();
    setQuery({});
    fetchBooks({});
  };

  const columns: ColumnsType<Book> = [
    { title: '名称', dataIndex: 'name', key: 'name', width: 200,
      render: (v: string) => <Text strong style={{ fontSize: 12 }}>{v}</Text>,
      sorter: (a, b) => a.name.localeCompare(b.name)
    },
    { title: '封面', dataIndex: 'cover', key: 'cover', width: 90,
      render: (src?: string) => src ? (
        <Image src={src} width={48} height={48} style={{ objectFit: 'cover', borderRadius: 6 }} preview={false} />
      ) : <Text type="secondary" style={{ fontWeight: 600 }}>—</Text>
    },
    { title: '作者', dataIndex: 'author', key: 'author', width: 140,
      render: (v: string) => <span style={{ fontSize: 12, fontWeight: 600 }}>{v}</span>,
      sorter: (a, b) => a.author.localeCompare(b.author)
    },
    { title: '分类', dataIndex: 'category', key: 'category', width: 120,
      render: (v?: string) => v ? <span style={{ fontSize: 12, fontWeight: 600 }}>{v}</span> : <Text type="secondary" style={{ fontWeight: 600 }}>—</Text>
    },
    { title: '简介', dataIndex: 'desc', key: 'desc',
      ellipsis: { showTitle: false },
      render: (v?: string) => v ? (
        <Paragraph style={{ margin: 0, fontSize: 12, fontWeight: 600 }} ellipsis={{ rows: 2, tooltip: v }}>
          {v}
        </Paragraph>
      ) : <Text type="secondary" style={{ fontWeight: 600 }}>—</Text>
    },
    { title: '库存', dataIndex: 'stock', key: 'stock', width: 100,
      render: (v?: number) => <span style={{ fontSize: 12, fontWeight: 600 }}>{v ?? 0}</span>,
      sorter: (a, b) => (a.stock || 0) - (b.stock || 0)
    },
  ];

  return (
    <Card
      title={<Title level={5} style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>馆藏图书（只读）</Title>}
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
        <Form.Item name="name" label="名称">
          <Input allowClear placeholder="请输入" style={{ width: 220, fontWeight: 600 }} />
        </Form.Item>
        <Form.Item name="author" label="作者">
          <Input allowClear placeholder="请输入" style={{ width: 220, fontWeight: 600 }} />
        </Form.Item>
        <Form.Item name="category" label="分类">
          <Select allowClear placeholder="请选择" options={categoryOptions} loading={catLoading} style={{ width: 200, fontWeight: 600 }} />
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

      {/* 表格（内部滚动） */}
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
    </Card>
  );
};

export default ReaderBookList;
