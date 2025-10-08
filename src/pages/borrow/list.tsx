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

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000/api';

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

// 小工具：把 Date/ISO 字符串格式化成 YYYY-MM-DD HH:mm
function fmt(dt?: string | Date): string {
  if (!dt) return '';
  const d = typeof dt === 'string' ? new Date(dt) : dt;
  if (Number.isNaN(d.getTime())) return '';
  const Y = d.getFullYear();
  const M = String(d.getMonth() + 1).padStart(2, '0');
  const D = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${Y}-${M}-${D} ${h}:${m}`;
}

const BorrowListPage: React.FC = () => {
  const [form] = Form.useForm<Query>();
  const [query, setQuery] = useState<Query>({});
  const [data, setData] = useState<BorrowRecord[]>([]);
  const [loading, setLoading] = useState(false);

  // 表格内部滚动高度自适应
  const wrapRef = useRef<HTMLDivElement>(null);
  const [tableY, setTableY] = useState<number>(420);
  useEffect(() => {
    const BOTTOM_GAP = 140;
    const calc = () => {
      const top = wrapRef.current?.getBoundingClientRect().top ?? 0;
      const y = Math.max(220, Math.floor(window.innerHeight - top - BOTTOM_GAP));
      setTableY(y);
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);

  // 兼容：数组 or { list: [] }
  const fetchBorrows = async (q: Query = {}) => {
    try {
      setLoading(true);
      const usp = new URLSearchParams();
      if (q.bookName) usp.set('bookName', q.bookName);
      if (q.status) usp.set('status', q.status);
      if (q.borrower) usp.set('borrowerName', q.borrower); // 后端用 borrowerName
      const url = `${API_BASE}/borrows${usp.toString() ? `?${usp.toString()}` : ''}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error(await res.text());
      const json = await res.json();

      const rawList: any[] = Array.isArray(json) ? json : Array.isArray(json?.list) ? json.list : [];
      const now = Date.now();

      const normalized: BorrowRecord[] = rawList.map((it: any) => {
        const id = String(it.id || it._id || '');
        const bookName = it.bookName || it.book?.name || '';
        const author = it.author || it.book?.author || '';
        const borrower = it.borrower || it.borrowerName || '';
        const borrowAt = it.borrowAt || fmt(it.borrowDate);
        const returnAt = it.returnAt || fmt(it.returnDate);

        // 优先后端 statusComputed；其次用 status；再兜底按 dueDate 推断 overdue
        let status: BorrowStatus =
          (it.statusComputed || it.status || 'borrowed') as BorrowStatus;
        if (!returnAt && (it.status === 'borrowed' || !it.status) && it.dueDate) {
          const dueMs = new Date(it.dueDate).getTime();
          if (!Number.isNaN(dueMs) && dueMs < now) status = 'overdue';
        }

        return { id, bookName, author, borrower, status, borrowAt, returnAt };
      });

      setData(normalized);
    } catch (e: any) {
      console.error('[borrow list] fetch error:', e);
      message.error(`加载借阅数据失败：${e?.message || e}`);
      setData([]); // 防御：保证 data 一定是数组
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBorrows({});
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

  // 额外在前端再过滤一次（与服务端参数查询叠加）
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
      setQuery(vals);
      fetchBorrows(vals);
    });
  };
  const onReset = () => {
    form.resetFields();
    setQuery({});
    fetchBorrows({});
  };

  // 标记归还 / 删除 —— 调用后端并刷新
  const markReturn = async (record: BorrowRecord) => {
    try {
      const res = await fetch(`${API_BASE}/borrows/${record.id}/return`, { method: 'PUT' });
      if (!res.ok) throw new Error(await res.text());
      message.success('已标记为归还');
      fetchBorrows(query);
    } catch (e: any) {
      message.error(`操作失败：${e?.message || e}`);
    }
  };

  const onDelete = async (record: BorrowRecord) => {
    try {
      const res = await fetch(`${API_BASE}/borrows/${record.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await res.text());
      message.success('已删除');
      fetchBorrows(query);
    } catch (e: any) {
      message.error(`删除失败：${e?.message || e}`);
    }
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
