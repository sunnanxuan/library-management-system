// src/pages/borrow/index.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Card, Form, Select, Space, Button, Table, Typography, Tag, Popconfirm, message, ConfigProvider
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { SearchOutlined, ReloadOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

type BorrowStatus = 'borrowed' | 'returned' | 'overdue';

type BorrowRecord = {
  id: string;
  bookName: string;
  author: string;
  borrower: string;
  status: BorrowStatus;
  borrowAt: string;  // YYYY-MM-DD HH:mm
  returnAt?: string; // YYYY-MM-DD HH:mm
};

type Query = {
  bookName?: string;
  status?: BorrowStatus;
  borrower?: string;
};

// ---- 示例数据（可替换为接口返回）----
const seed: BorrowRecord[] = [
  { id: '1', bookName: '重构', author: 'Martin Fowler', borrower: '张三', status: 'borrowed', borrowAt: '2023-03-21 10:20' },
  { id: '2', bookName: '活着', author: '余华', borrower: '李四', status: 'returned', borrowAt: '2023-03-18 14:00', returnAt: '2023-03-22 09:10' },
  { id: '3', bookName: '万历十五年', author: '黄仁宇', borrower: '王五', status: 'overdue', borrowAt: '2023-03-10 16:40' },
  { id: '4', bookName: '小王子', author: '圣埃克苏佩里', borrower: '赵六', status: 'borrowed', borrowAt: '2023-03-20 08:30' },
  { id: '5', bookName: '设计模式', author: 'Erich Gamma 等', borrower: '钱七', status: 'returned', borrowAt: '2023-03-01 12:00', returnAt: '2023-03-08 18:20' },
];

const STATUS_OPTIONS = [
  { label: '借出中', value: 'borrowed' as BorrowStatus },
  { label: '已归还', value: 'returned' as BorrowStatus },
  { label: '逾期', value: 'overdue' as BorrowStatus },
];

const statusTag = (s: BorrowStatus) => {
  const map: Record<BorrowStatus, { color: string; text: string }> = {
    borrowed: { color: 'processing', text: '借出中' },
    returned: { color: 'success', text: '已归还' },
    overdue: { color: 'error', text: '逾期' },
  };
  const m = map[s];
  return <Tag color={m.color as any} style={{ fontSize: 12, paddingInline: 8 }}>{m.text}</Tag>;
};

const BorrowListPage: React.FC = () => {
  const [form] = Form.useForm<Query>();
  const [query, setQuery] = useState<Query>({});
  const [data, setData] = useState<BorrowRecord[]>(seed);
  const [loading, setLoading] = useState(false);

  // 表格内部滚动高度自适应
  const wrapRef = useRef<HTMLDivElement>(null);
  const [tableY, setTableY] = useState<number>(420);
  useEffect(() => {
    const BOTTOM_GAP = 140; // 预留分页/间距
    const calc = () => {
      const top = wrapRef.current?.getBoundingClientRect().top ?? 0;
      const y = Math.max(220, Math.floor(window.innerHeight - top - BOTTOM_GAP));
      setTableY(y);
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);

  // 下拉选项：从当前数据生成
  const bookOptions = useMemo(
    () => Array.from(new Set(data.map(d => d.bookName))).map(n => ({ label: n, value: n })),
    [data]
  );
  const borrowerOptions = useMemo(
    () => Array.from(new Set(data.map(d => d.borrower))).map(n => ({ label: n, value: n })),
    [data]
  );

  // 过滤
  const filteredData = useMemo(() => {
    const { bookName, status, borrower } = query;
    return data.filter(d => {
      const hitBook = !bookName || d.bookName === bookName;
      const hitStatus = !status || d.status === status;
      const hitBorrower = !borrower || d.borrower === borrower;
      return hitBook && hitStatus && hitBorrower;
    });
  }, [data, query]);

  const onSearch = () => {
    form.validateFields().then(vals => {
      setLoading(true);
      setQuery(vals);
      setTimeout(() => setLoading(false), 300);
    });
  };
  const onReset = () => {
    form.resetFields();
    setQuery({});
  };

  const markReturn = (record: BorrowRecord) => {
    if (record.status === 'returned') return;
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mi = String(now.getMinutes()).padStart(2, '0');
    const ret = `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
    setData(prev => prev.map(it => it.id === record.id ? { ...it, status: 'returned', returnAt: ret } : it));
    message.success('已标记为归还');
  };

  const onDelete = (record: BorrowRecord) => {
    setData(prev => prev.filter(it => it.id !== record.id));
    message.success('已删除');
  };

  const columns: ColumnsType<BorrowRecord> = [
    { title: '书籍名称', dataIndex: 'bookName', key: 'bookName', width: 220, render: (v: string) => <Text strong style={{ fontSize: 12 }}>{v}</Text>, sorter: (a, b) => a.bookName.localeCompare(b.bookName) },
    { title: '状态', dataIndex: 'status', key: 'status', width: 100, render: (v: BorrowStatus) => statusTag(v), filters: STATUS_OPTIONS.map(s => ({ text: s.label, value: s.value })), onFilter: (val, rec) => rec.status === val },
    { title: '书籍作者', dataIndex: 'author', key: 'author', width: 160, render: (v: string) => <span style={{ fontSize: 12 }}>{v}</span>, sorter: (a, b) => a.author.localeCompare(b.author) },
    { title: '借阅人', dataIndex: 'borrower', key: 'borrower', width: 140, render: (v: string) => <span style={{ fontSize: 12 }}>{v}</span>, sorter: (a, b) => a.borrower.localeCompare(b.borrower) },
    { title: '借阅时间', dataIndex: 'borrowAt', key: 'borrowAt', width: 160, render: (v: string) => <span style={{ fontSize: 12 }}>{v}</span>, sorter: (a, b) => a.borrowAt.localeCompare(b.borrowAt) },
    { title: '归还时间', dataIndex: 'returnAt', key: 'returnAt', width: 160, render: (v?: string) => v ? <span style={{ fontSize: 12 }}>{v}</span> : <Text type="secondary">—</Text>, sorter: (a, b) => (a.returnAt || '').localeCompare(b.returnAt || '') },
    {
      title: '操作', key: 'actions', width: 160, fixed: 'right',
      render: (_, record) => (
        <Space>
          {record.status !== 'returned' && (
            <Button type="link" size="small" onClick={() => markReturn(record)}>归还</Button>
          )}
          <Popconfirm title="确认删除该记录？" onConfirm={() => onDelete(record)}>
            <Button type="link" size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card
      title={<Title level={5} style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>书籍借阅</Title>}
      bodyStyle={{ paddingTop: 12 }}
    >
      {/* 筛选区 */}
      <Form<Query>
        form={form}
        layout="inline"
        size="small"
        onFinish={onSearch}
        style={{ marginBottom: 12, display: 'flex', flexWrap: 'wrap', gap: 12 }}
      >
        <Form.Item name="bookName" label="书籍名称" style={{ marginBottom: 8 }}>
          <Select allowClear placeholder="请选择" options={bookOptions} style={{ width: 220 }} />
        </Form.Item>
        <Form.Item name="status" label="状态" style={{ marginBottom: 8 }}>
          <Select allowClear placeholder="请选择" options={STATUS_OPTIONS} style={{ width: 160 }} />
        </Form.Item>
        <Form.Item name="borrower" label="借阅人" style={{ marginBottom: 8 }}>
          <Select allowClear placeholder="请选择" options={borrowerOptions} style={{ width: 180 }} />
        </Form.Item>
        <Form.Item style={{ marginBottom: 8 }}>
          <Space>
            <Button type="primary" htmlType="submit" icon={<SearchOutlined />} loading={loading}>搜索</Button>
            <Button onClick={onReset} icon={<ReloadOutlined />}>清空</Button>
          </Space>
        </Form.Item>
      </Form>

      {/* 表格区域（内部滚动 + 小号样式） */}
      <div ref={wrapRef}>
        <ConfigProvider
          theme={{
            components: {
              Table: { fontSize: 12 },
              Typography: { fontSize: 12 },
              Button: { fontSize: 12, controlHeight: 24 },
              Pagination: { fontSize: 12, itemSize: 24 },
            },
          }}
        >
          <Table<BorrowRecord>
            rowKey="id"
            columns={columns}
            dataSource={filteredData}
            loading={loading}
            pagination={{ pageSize: 8, showSizeChanger: false, size: 'small' }}
            scroll={{ x: 980, y: tableY }}
            sticky
            size="small"
          />
        </ConfigProvider>
      </div>
    </Card>
  );
};

export default BorrowListPage;
