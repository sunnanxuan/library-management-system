// src/pages/user/index.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Card, Form, Input, Select, Space, Button, Table, Typography, Tag,
  Popconfirm, message, Drawer, ConfigProvider
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, SearchOutlined, ReloadOutlined } from '@ant-design/icons';

const { Title } = Typography;
const LS_KEY = 'users';

type User = {
  id: string;
  account: string;        // 账号
  username: string;       // 用户名
  status: 'enabled' | 'disabled';
  createdAt: string;      // YYYY-MM-DD
};

type UserForm = Omit<User, 'id' | 'createdAt'>;
type Query = { name?: string; status?: 'enabled' | 'disabled' };

const STATUS_OPTIONS = [
  { label: '启用', value: 'enabled' },
  { label: '禁用', value: 'disabled' },
];

// 本地无数据时的演示数据
const seed: User[] = [
  { id: 'u1', account: '100001', username: '张三', status: 'enabled',  createdAt: '2023-06-11' },
  { id: 'u2', account: '100002', username: '李四', status: 'disabled', createdAt: '2023-06-11' },
  { id: 'u3', account: '100003', username: '王五', status: 'enabled',  createdAt: '2023-06-11' },
  { id: 'u4', account: '100004', username: '赵六', status: 'enabled',  createdAt: '2023-06-11' },
  { id: 'u5', account: '100005', username: '钱七', status: 'disabled', createdAt: '2023-06-11' },
  { id: 'u6', account: '100006', username: '孙八', status: 'enabled',  createdAt: '2023-06-11' },
  { id: 'u7', account: '100007', username: '周九', status: 'enabled',  createdAt: '2023-06-11' },
  { id: 'u8', account: '100008', username: '吴十', status: 'disabled', createdAt: '2023-06-11' },
  { id: 'u9', account: '100009', username: '郑十一', status: 'enabled', createdAt: '2023-06-11' },
  { id: 'u10', account: '100010', username: '冯十二', status: 'enabled', createdAt: '2023-06-11' }, 
  { id: 'u11', account: '100011', username: '陈十三', status: 'disabled', createdAt: '2023-06-11' },
  { id: 'u12', account: '100012', username: '褚十四', status: 'enabled', createdAt: '2023-06-11' },
  { id: 'u13', account: '100013', username: '卫十五', status: 'enabled', createdAt: '2023-06-11' },
  { id: 'u14', account: '100014', username: '蒋十六', status: 'disabled', createdAt: '2023-06-11' },
  { id: 'u15', account: '100015', username: '沈十七', status: 'enabled', createdAt: '2023-06-11' },
];


const UserListPage: React.FC = () => {
  // 数据持久化
  const [data, setData] = useState<User[]>(() => {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as User[]) : seed;
  });
  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  }, [data]);

  // 查询
  const [form] = Form.useForm<Query>();
  const [query, setQuery] = useState<Query>({});
  const [loading, setLoading] = useState(false);

  // 新增/编辑
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [editForm] = Form.useForm<UserForm>();

  // ========= 关键：内部滚动 + 自适应高度（避免整页滚动） =========
  const tableWrapRef = useRef<HTMLDivElement>(null);
  const [tableY, setTableY] = useState<number>(420);
  useEffect(() => {
    const BOTTOM_GAP = 128; // 分页 + 卡片内边距 + 余量（越大页面越“短”）
    const MIN_Y = 260;      // 表格最小可视高度
    const calc = () => {
      const top = tableWrapRef.current?.getBoundingClientRect().top ?? 0;
      const vh = window.innerHeight;
      const y = Math.max(MIN_Y, Math.floor(vh - top - BOTTOM_GAP));
      setTableY(y);
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);
  // =========================================================

  // 过滤
  const filtered = useMemo(() => {
    const nameQ = (query.name ?? '').trim().toLowerCase();
    const statusQ = query.status;
    return data.filter(d => {
      const byName =
        !nameQ ||
        d.username.toLowerCase().includes(nameQ) ||
        d.account.toLowerCase().includes(nameQ);
      const byStatus = !statusQ || d.status === statusQ;
      return byName && byStatus;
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
  const onEdit = (record: User) => {
    setEditing(record);
    editForm.setFieldsValue({
      account: record.account,
      username: record.username,
      status: record.status,
    });
    setDrawerOpen(true);
  };
  const onDelete = (record: User) => {
    setData(prev => prev.filter(d => d.id !== record.id));
    message.success('已删除');
  };

  const onSubmit = () => {
    editForm.validateFields().then((values: UserForm) => {
      const dup = data.some(
        d =>
          d.account.trim() === values.account.trim() &&
          (!editing || d.id !== editing.id)
      );
      if (dup) {
        message.warning('该账号已存在');
        return;
      }

      if (editing) {
        setData(prev =>
          prev.map(d => (d.id === editing.id ? { ...d, ...values } : d))
        );
        message.success('已保存修改');
      } else {
        const id = String(Date.now());
        const createdAt = new Date().toISOString().slice(0, 10);
        const newUser: User = { id, createdAt, ...values };
        setData(prev => [newUser, ...prev]);
        message.success('新增成功');
      }
      setDrawerOpen(false);
    });
  };

  // 列定义
  const columns: ColumnsType<User> = [
    {
      title: <span style={{ fontWeight: 700 }}>账号</span>,
      dataIndex: 'account',
      key: 'account',
      width: 200,
      render: (v: string) => <span style={{ fontSize: 12, fontWeight: 600 }}>{v}</span>,
      sorter: (a, b) => a.account.localeCompare(b.account),
    },
    {
      title: <span style={{ fontWeight: 700 }}>用户名</span>,
      dataIndex: 'username',
      key: 'username',
      width: 180,
      render: (v: string) => <span style={{ fontSize: 12, fontWeight: 600 }}>{v}</span>,
      sorter: (a, b) => a.username.localeCompare(b.username),
    },
    {
      title: <span style={{ fontWeight: 700 }}>状态</span>,
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (s: User['status']) =>
        s === 'enabled' ? (
          <Tag color="green" style={{ fontSize: 12, paddingInline: 8 }}>启用</Tag>
        ) : (
          <Tag color="default" style={{ fontSize: 12, paddingInline: 8 }}>禁用</Tag>
        ),
      filters: STATUS_OPTIONS.map(o => ({ text: o.label, value: o.value })),
      onFilter: (val, rec) => rec.status === val,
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
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" style={{ fontWeight: 600 }} onClick={() => onEdit(record)}>
            编辑
          </Button>
          <Popconfirm title="确认删除该用户？" onConfirm={() => onDelete(record)}>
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
      title={<Title level={5} style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>用户列表</Title>}
      extra={
        <Button type="primary" size="small" icon={<PlusOutlined />} onClick={onAdd} style={{ fontWeight: 600 }}>
          添加
        </Button>
      }
      bodyStyle={{ paddingTop: 12, paddingBottom: 8 }}  // 收紧留白，避免整页滚动
    >
      {/* 筛选区（小号+紧凑） */}
      <Form<Query>
        form={form}
        layout="inline"
        size="small"
        onFinish={onSearch}
        style={{ marginBottom: 8, display: 'flex', flexWrap: 'wrap', gap: 12 }}
      >
        <Form.Item name="name" label={<span style={{ fontWeight: 600 }}>名称</span>}>
          <Input allowClear placeholder="账号/用户名" style={{ width: 220, fontWeight: 600 }} />
        </Form.Item>
        <Form.Item name="status" label={<span style={{ fontWeight: 600 }}>状态</span>}>
          <Select allowClear placeholder="请选择" options={STATUS_OPTIONS} style={{ width: 160, fontWeight: 600 }} />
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

      {/* 表格（只在这里滚动，自适应高度） */}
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
          <Table<User>
            rowKey="id"
            columns={columns}
            dataSource={filtered}
            loading={loading}
            pagination={{ pageSize: 10, showSizeChanger: false, size: 'small', style: { marginTop: 8 } }}
            scroll={{ x: 980, y: tableY }}  // ← 内部滚动高度
            sticky
            size="small"
          />
        </ConfigProvider>
      </div>

      {/* 新增/编辑 抽屉 */}
      <Drawer
        title={editing ? '编辑用户' : '新增用户'}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={480}
        destroyOnClose
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>取消</Button>
            <Button type="primary" onClick={onSubmit}>保存</Button>
          </Space>
        }
      >
        <Form<UserForm> layout="vertical" form={editForm}>
          <Form.Item name="account" label="账号" rules={[{ required: true, message: '请输入账号' }]}>
            <Input placeholder="如：学号/工号/邮箱/手机号" />
          </Form.Item>
          <Form.Item name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input placeholder="如：张三" />
          </Form.Item>
          <Form.Item name="status" label="状态" rules={[{ required: true, message: '请选择状态' }]} initialValue="enabled">
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
        </Form>
      </Drawer>
    </Card>
  );
};

export default UserListPage;
