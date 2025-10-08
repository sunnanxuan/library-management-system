// src/pages/book/index.tsx
import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  Card, Form, Input, Select, Space, Button, Table, Typography, Image,
  Popconfirm, message, Drawer, InputNumber, ConfigProvider
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, SearchOutlined, ReloadOutlined } from '@ant-design/icons';

const { Text, Paragraph, Title } = Typography;

type Book = {
  id: string;
  name: string;
  cover?: string;
  author: string;
  category?: string;
  desc?: string;
  stock: number;
  createdAt: string;
};

// 表单的类型（不含 id 和 createdAt）
type BookForm = Omit<Book, 'id' | 'createdAt'>;

const CATEGORY_OPTIONS = [
  { label: '文学', value: '文学' },
  { label: '历史', value: '历史' },
  { label: '计算机', value: '计算机' },
  { label: '管理', value: '管理' },
  { label: '其他', value: '其他' },
];

const seed: Book[] = [
  { id: '1', name: '背影', cover: 'https://picsum.photos/seed/book1/80/80', author: '朱自清', category: '文学', desc: '现代散文代表作，亲情细腻感人。', stock: 100, createdAt: '2023-03-23' },
  { id: '2', name: '万历十五年', cover: 'https://picsum.photos/seed/book2/80/80', author: '黄仁宇', category: '历史', desc: '以制度视角审视明朝的关键一年。', stock: 72, createdAt: '2023-03-23' },
  { id: '3', name: '重构', cover: 'https://picsum.photos/seed/book3/80/80', author: 'Martin Fowler', category: '计算机', desc: '通过小步修改改善代码设计的经典。', stock: 66, createdAt: '2023-03-23' },
  { id: '4', name: '穷查理宝典', cover: 'https://picsum.photos/seed/book4/80/80', author: '彼得·考夫曼', category: '管理', desc: '查理·芒格的思维模型与人生智慧。', stock: 77, createdAt: '2023-03-23' },
  { id: '5', name: '人类简史', cover: 'https://picsum.photos/seed/book5/80/80', author: '尤瓦尔·赫拉利', category: '历史', desc: '从认知革命到科学革命的人类全史。', stock: 91, createdAt: '2023-03-23' },
  { id: '6', name: '活着', cover: 'https://picsum.photos/seed/book6/80/80', author: '余华', category: '文学', desc: '一个普通农民的一生，悲欢离合。', stock: 88, createdAt: '2023-03-23' },
  { id: '7', name: '小王子', cover: 'https://picsum.photos/seed/book7/80/80', author: '圣埃克苏佩里', category: '文学', desc: '童话般的哲理故事，适合各个年龄层。', stock: 120, createdAt: '2023-03-23' },
  { id: '8', name: '设计模式', cover: 'https://picsum.photos/seed/book8/80/80', author: 'Erich Gamma 等', category: '计算机', desc: '软件设计中常见问题的解决方案。', stock: 54, createdAt: '2023-03-23' },
  { id: '9', name: '原则', cover: 'https://picsum.photos/seed/book9/80/80', author: '瑞·达利欧', category: '管理', desc: '桥水基金创始人的生活与工作原则。', stock: 60, createdAt: '2023-03-23' },
  { id: '10', name: '时间简史', cover: 'https://picsum.photos/seed/book10/80/80', author: '斯蒂芬·霍金', category: '其他', desc: '宇宙学的通俗读物，探索时间与空间。', stock: 45, createdAt: '2023-03-23' },
  { id: '11', name: '活着', cover: 'https://picsum.photos/seed/book11/80/80', author: '余华', category: '文学', desc: '一个普通农民的一生，悲欢离合。', stock: 88, createdAt: '2023-03-23' },
  { id: '12', name: '小王子', cover: 'https://picsum.photos/seed/book12/80/80', author: '圣埃克苏佩里', category: '文学', desc: '童话般的哲理故事，适合各个年龄层。', stock: 120, createdAt: '2023-03-23' },
  { id: '13', name: '设计模式', cover: 'https://picsum.photos/seed/book13/80/80', author: 'Erich Gamma 等', category: '计算机', desc: '软件设计中常见问题的解决方案。', stock: 54, createdAt: '2023-03-23' },
  { id: '14', name: '原则', cover: 'https://picsum.photos/seed/book14/80/80', author: '瑞·达利欧', category: '管理', desc: '桥水基金创始人的生活与工作原则。', stock: 60, createdAt: '2023-03-23' },
  { id: '15', name: '时间简史', cover: 'https://picsum.photos/seed/book15/80/80', author: '斯蒂芬·霍金', category: '其他', desc: '宇宙学的通俗读物，探索时间与空间。', stock: 45, createdAt: '2023-03-23' },
];

type Query = { name?: string; author?: string; category?: string };

const BookList: React.FC = () => {
  const [form] = Form.useForm<Query>();
  const [query, setQuery] = useState<Query>({});
  const [data, setData] = useState<Book[]>(seed);
  const [loading, setLoading] = useState(false);

  // ====== 关键：表格内部滚动高度自适应，额外预留更大底部空间，避免出现页面整体滚动条 ======
  const tableWrapRef = useRef<HTMLDivElement>(null);
  const [tableY, setTableY] = useState<number>(420);
  useEffect(() => {
    const BOTTOM_GAP = 140; // 可按需要调大/调小：包含分页高度 + 卡片内边距 + 安全余量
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
  // ========================================================================

  const filteredData = useMemo(() => {
    const qName = (query.name ?? '').toLowerCase();
    const qAuthor = (query.author ?? '').toLowerCase();
    const qCat = query.category ?? '';
    return data.filter((b) => {
      const hitName = !qName || b.name.toLowerCase().includes(qName);
      const hitAuthor = !qAuthor || b.author.toLowerCase().includes(qAuthor);
      const hitCat = !qCat || b.category === qCat;
      return hitName && hitAuthor && hitCat;
    });
  }, [data, query]);

  const onSearch = () => {
    form.validateFields().then((values) => {
      setLoading(true);
      setQuery(values);
      setTimeout(() => setLoading(false), 400);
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

  const onEdit = (record: Book) => {
    setEditing(record);
    const { name, author, category, cover, desc, stock } = record;
    editForm.setFieldsValue({ name, author, category, cover, desc, stock });
    setDrawerOpen(true);
  };

  const onDelete = (record: Book) => {
    setData((prev) => prev.filter((b) => b.id !== record.id));
    message.success('已删除');
  };

  // 抽屉：添加/编辑
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Book | null>(null);
  const [editForm] = Form.useForm<BookForm>();

  const onSubmitBook = () => {
    editForm.validateFields().then((values: BookForm) => {
      if (editing) {
        setData((prev) => prev.map((b) => (b.id === editing.id ? { ...b, ...values } : b)));
        message.success('已保存修改');
      } else {
        const id = String(Date.now());
        const createdAt = new Date().toISOString().slice(0, 10);
        const newBook: Book = { id, createdAt, ...values };
        setData((prev) => [newBook, ...prev]);
        message.success('新增成功');
      }
      setDrawerOpen(false);
    });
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
      filters: CATEGORY_OPTIONS.map((c) => ({ text: c.label, value: c.value })),
      onFilter: (val, record) => record.category === val,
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
      sorter: (a, b) => a.stock - b.stock,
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
      bodyStyle={{ paddingTop: 12, paddingBottom: 8 }} // ↓ 缩小卡片底部留白
    >
      {/* 筛选区（小号 + 加粗） */}
      <Form<Query>
        form={form}
        layout="inline"
        size="small"
        onFinish={onSearch}
        style={{ marginBottom: 8, display: 'flex', flexWrap: 'wrap', gap: 12 }} // ↓ 降低与表格间距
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
            options={CATEGORY_OPTIONS}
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

      {/* 表格区域（小号 + 加粗 + 内部滚动，自适应高度） */}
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
            rowKey="id"
            columns={columns}
            dataSource={filteredData}
            loading={loading}
            pagination={{ pageSize: 10, showSizeChanger: false, size: 'small', style: { marginTop: 8 } }}
            scroll={{ x: 980, y: tableY }}   // 只在表格内滚动
            sticky                            // 表头吸顶
            size="small"
          />
        </ConfigProvider>
      </div>

      {/* 添加/编辑 抽屉 */}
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
            <Select allowClear options={CATEGORY_OPTIONS} placeholder="请选择分类" />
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
