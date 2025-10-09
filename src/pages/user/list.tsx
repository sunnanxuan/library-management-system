// src/pages/user/index.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Card, Form, Input, Select, Space, Button, Table, Typography, Tag,
  Popconfirm, message, Drawer, ConfigProvider
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, SearchOutlined, ReloadOutlined } from '@ant-design/icons';

const { Title } = Typography;

// 后端 API 根地址（前端 .env 可配置 REACT_APP_API_BASE）
const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000/api';

type User = {
  id?: string;              // 兼容 id/_id
  _id?: string;
  account: string;          // 账号
  name: string;             // 名称（后端字段是 name）
  status: 'enabled' | 'disabled';
  role: 'user' | 'admin';   // ✅ 新增：角色
  createdAt?: string;       // ISO 字符串（这里显示前 10 位）
};

type UserForm = Omit<User, 'id' | '_id' | 'createdAt'>;
type Query = { name?: string; status?: 'enabled' | 'disabled'; role?: 'user' | 'admin' };

const STATUS_OPTIONS = [
  { label: '启用', value: 'enabled' },
  { label: '禁用', value: 'disabled' },
];

const ROLE_OPTIONS = [
  { label: '用户', value: 'user' as const },
  { label: '管理员', value: 'admin' as const },
];

const UserListPage: React.FC = () => {
  const [data, setData] = useState<User[]>([]);
  const [form] = Form.useForm<Query>();
  const [query, setQuery] = useState<Query>({});
  const [loading, setLoading] = useState(false);

  // 新增/编辑（仍是本地编辑；如要落库可改为调用后端）
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [editForm] = Form.useForm<UserForm>();

  // ========= 表格内部滚动 + 自适应高度 =========
  const tableWrapRef = useRef<HTMLDivElement>(null);
  const [tableY, setTableY] = useState<number>(420);
  useEffect(() => {
    const BOTTOM_GAP = 128; // 分页 + 卡片内边距 + 余量
    const MIN_Y = 260;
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
  // =============================================

  // 拉取用户列表（兼容：数组 或 { list }）
  const fetchUsers = async (q: Query = {}) => {
    try {
      setLoading(true);
      const usp = new URLSearchParams();
      if (q.name) {
        usp.set('name', q.name);
        usp.set('keyword', q.name); // 兼容后端可能的参数名
      }
      if (q.status) usp.set('status', q.status);
      if (q.role) usp.set('role', q.role);

      const url = `${API_BASE}/users${usp.toString() ? `?${usp.toString()}` : ''}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(await res.text());

      const payload = await res.json();
      const arr: any[] = Array.isArray(payload)
        ? payload
        : (payload && Array.isArray(payload.list) ? payload.list : []);

      const normalized: User[] = arr.map((u: any) => ({
        id: String(u.id || u._id || ''),
        _id: u._id,
        account: u.account || '',
        name: u.name || u.username || '',
        status: (u.status === 'disabled' ? 'disabled' : 'enabled') as User['status'],
        role: (u.role === 'admin' ? 'admin' : 'user') as User['role'], // ✅ 取后端角色
        createdAt: u.createdAt ? String(u.createdAt).slice(0, 10) : undefined,
      }));

      setData(normalized);
    } catch (e: any) {
      message.error(`加载用户失败：${e?.message || e}`);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers({});
  }, []);

  // 过滤（前端二次过滤）
  const filtered = useMemo(() => {
    const nameQ = (query.name ?? '').trim().toLowerCase();
    const statusQ = query.status;
    const roleQ = query.role;
    return data.filter(d => {
      const byName =
        !nameQ ||
        d.name?.toLowerCase().includes(nameQ) ||
        d.account?.toLowerCase().includes(nameQ);
      const byStatus = !statusQ || d.status === statusQ;
      const byRole = !roleQ || d.role === roleQ;
      return byName && byStatus && byRole;
    });
  }, [data, query]);

  // 事件
  const onSearch = () => {
    form.validateFields().then(v => {
      setQuery(v);
      fetchUsers(v); // 同步走后端筛选
    });
  };

  const onReset = () => {
    form.resetFields();
    setQuery({});
    fetchUsers({});
  };

  const onAdd = () => {
    setEditing(null);
    editForm.resetFields();
    editForm.setFieldsValue({ status: 'enabled', role: 'user' } as any);
    setDrawerOpen(true);
  };

  const onEdit = (record: User) => {
    setEditing(record);
    editForm.setFieldsValue({
      account: record.account,
      name: record.name,
      status: record.status,
      role: record.role,
    } as any);
    setDrawerOpen(true);
  };

  const onDelete = (record: User) => {
    // 这里只本地删除以保持页面交互；如需落库，可调用 DELETE /api/users/:id 再刷新
    setData(prev => prev.filter(d => (d.id || d._id) !== (record.id || record._id)));
    message.success('已删除（仅本地）');
  };

  const onSubmit = () => {
    editForm.validateFields().then((values: UserForm) => {
      const dup = data.some(
        d =>
          d.account.trim() === values.account.trim() &&
          (!editing || (d.id || d._id) !== (editing.id || editing._id))
      );
      if (dup) {
        message.warning('该账号已存在');
        return;
      }

      if (editing) {
        setData(prev =>
          prev.map(d =>
            (d.id || d._id) === (editing.id || editing._id)
              ? { ...d, ...values }
              : d
          )
        );
        message.success('已保存修改（仅本地）');
      } else {
        const id = String(Date.now());
        const createdAt = new Date().toISOString().slice(0, 10);
        const newUser: User = { id, createdAt, ...values };
        setData(prev => [newUser, ...prev]);
        message.success('新增成功（仅本地）');
      }
      setDrawerOpen(false);
    });
  };

  // 列定义：新增“角色”列
  const columns: ColumnsType<User> = [
    {
      title: <span style={{ fontWeight: 700 }}>账号</span>,
      dataIndex: 'account',
      key: 'account',
      width: 200,
      render: (v: string) => <span style={{ fontSize: 12, fontWeight: 600 }}>{v}</span>,
      sorter: (a, b) => (a.account || '').localeCompare(b.account || ''),
    },
    {
      title: <span style={{ fontWeight: 700 }}>名称</span>,
      dataIndex: 'name',
      key: 'name',
      width: 180,
      render: (v: string) => <span style={{ fontSize: 12, fontWeight: 600 }}>{v}</span>,
      sorter: (a, b) => (a.name || '').localeCompare(b.name || ''),
    },
    {
      title: <span style={{ fontWeight: 700 }}>角色</span>, // ✅ 新增
      dataIndex: 'role',
      key: 'role',
      width: 120,
      render: (r: User['role']) =>
        r === 'admin' ? (
          <Tag color="blue" style={{ fontSize: 12, paddingInline: 8 }}>管理员</Tag>
        ) : (
          <Tag color="default" style={{ fontSize: 12, paddingInline: 8 }}>用户</Tag>
        ),
      filters: ROLE_OPTIONS.map(o => ({ text: o.label, value: o.value })),
      onFilter: (val, rec) => rec.role === val,
      sorter: (a, b) => (a.role || '').localeCompare(b.role || ''),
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
      render: (v?: string) => <span style={{ fontSize: 12, fontWeight: 600 }}>{v || '—'}</span>,
      sorter: (a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''),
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
          <Popconfirm title="确认删除该用户？（仅本地）" onConfirm={() => onDelete(record)}>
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
      bodyStyle={{ paddingTop: 12, paddingBottom: 8 }}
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
          <Input allowClear placeholder="账号/名称" style={{ width: 220, fontWeight: 600 }} />
        </Form.Item>
        <Form.Item name="status" label={<span style={{ fontWeight: 600 }}>状态</span>}>
          <Select allowClear placeholder="请选择" options={STATUS_OPTIONS} style={{ width: 160, fontWeight: 600 }} />
        </Form.Item>
        <Form.Item name="role" label={<span style={{ fontWeight: 600 }}>角色</span>}>
          <Select allowClear placeholder="请选择" options={ROLE_OPTIONS} style={{ width: 160, fontWeight: 600 }} />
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
            rowKey={(r) => r.id || r._id!}  // 兼容 id/_id
            columns={columns}
            dataSource={filtered}
            loading={loading}
            pagination={{ pageSize: 10, showSizeChanger: false, size: 'small', style: { marginTop: 8 } }}
            scroll={{ x: 980, y: tableY }}
            sticky
            size="small"
          />
        </ConfigProvider>
      </div>

      {/* 新增/编辑 抽屉（仅本地修改；如需落库可改成调用 PUT /api/users/:id） */}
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
          <Form.Item name="name" label="名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="如：张三" />
          </Form.Item>
          <Form.Item name="role" label="角色" rules={[{ required: true, message: '请选择角色' }]} initialValue="user">
            <Select options={ROLE_OPTIONS} />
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
