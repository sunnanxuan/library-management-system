// src/pages/home/index.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Card, Row, Col, Statistic, Typography, Tag, List, Avatar, Space, Button, message,
} from 'antd';
import {
  BookOutlined, UserOutlined, AppstoreOutlined, ShareAltOutlined,
  PlusOutlined, FileTextOutlined, TeamOutlined, ArrowRightOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const { Title, Text } = Typography;

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000/api';

type Book = {
  id?: string; _id?: string;
  name: string;
  author?: string;
  cover?: string;
  category?: string;
  createdAt?: string;
};
type Borrow = {
  id?: string; _id?: string;
  borrowerName?: string;
  status?: 'borrowed' | 'returned' | 'overdue';
  borrowDate?: string;
  dueDate?: string;
  returnDate?: string;
  book?: { name?: string; author?: string; cover?: string; category?: string };
};

function getCountFromPayload(p: any): number {
  if (Array.isArray(p)) return p.length;
  if (p && typeof p === 'object') {
    if (typeof p.total === 'number') return p.total;
    if (Array.isArray(p.list)) return p.list.length;
  }
  return 0;
}
function getListFromPayload<T = any>(p: any): T[] {
  if (Array.isArray(p)) return p as T[];
  if (p && Array.isArray(p.list)) return p.list as T[];
  return [];
}

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [listsMaxH, setListsMaxH] = useState(360);

  // —— 自适应：让底部两个列表在卡片内滚动，页面不出现整体滚动条 ——
  useEffect(() => {
    const calc = () => {
      const top = wrapRef.current?.getBoundingClientRect().top ?? 0;
      const vh = window.innerHeight;
      const BOTTOM_GAP = 140; // 预留底部呼吸空间
      const headerH = 110;    // 顶部统计区+间距的估算高度
      const actionsH = 84;    // 快捷入口区估算高度
      const rest = Math.max(240, Math.floor(vh - top - BOTTOM_GAP - headerH - actionsH));
      setListsMaxH(rest);
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);

  // —— 顶部统计数据 ——
  const [countBooks, setCountBooks] = useState(0);
  const [countCats, setCountCats] = useState(0);
  const [countUsers, setCountUsers] = useState(0);
  const [countBorrows, setCountBorrows] = useState(0);

  // —— 最近数据 ——
  const [recentBooks, setRecentBooks] = useState<Book[]>([]);
  const [recentBorrows, setRecentBorrows] = useState<Borrow[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchAll = async () => {
    try {
      setLoading(true);

      const [booksRes, catsRes, usersRes, borrowsRes] = await Promise.all([
        fetch(`${API_BASE}/books?page=1&pageSize=1`),
        fetch(`${API_BASE}/categories`),
        fetch(`${API_BASE}/users?page=1&pageSize=1`),
        fetch(`${API_BASE}/borrows?page=1&pageSize=1`),
      ]);

      const [booksPayload, catsPayload, usersPayload, borrowsPayload] = await Promise.all([
        booksRes.json(), catsRes.json(), usersRes.json(), borrowsRes.json(),
      ]);

      setCountBooks(getCountFromPayload(booksPayload));
      setCountCats(getCountFromPayload(catsPayload));
      setCountUsers(getCountFromPayload(usersPayload));
      setCountBorrows(getCountFromPayload(borrowsPayload));

      // 最近 8 条图书
      const rbRes = await fetch(`${API_BASE}/books?page=1&pageSize=8`);
      const rbPayload = await rbRes.json();
      const rbList = getListFromPayload<Book>(rbPayload).map(b => ({
        ...b,
        id: (b as any).id || (b as any)._id,
      }));
      // 简单按 createdAt 降序（如果没有就不动）
      rbList.sort((a, b) => (String(b.createdAt || '')).localeCompare(String(a.createdAt || '')));
      setRecentBooks(rbList);

      // 最近 8 条借阅
      const rboRes = await fetch(`${API_BASE}/borrows?page=1&pageSize=8`);
      const rboPayload = await rboRes.json();
      const rboList = getListFromPayload<Borrow>(rboPayload).map(r => ({
        ...r,
        id: (r as any).id || (r as any)._id,
      }));
      setRecentBorrows(rboList);
    } catch (e: any) {
      message.error(`首页数据加载失败：${e?.message || e}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const statusTag = (s?: Borrow['status']) => {
    const map: Record<NonNullable<Borrow['status']>, { color: 'processing' | 'success' | 'error' | 'default'; text: string }> = {
      borrowed: { color: 'processing', text: '借出中' },
      returned: { color: 'success', text: '已归还' },
      overdue:  { color: 'error', text: '逾期' },
    };
    if (!s) return <Tag>—</Tag>;
    const m = map[s] || { color: 'default', text: s };
    return <Tag color={m.color} style={{ fontSize: 12, paddingInline: 8 }}>{m.text}</Tag>;
  };

  const statCard = (title: string, value: number | string, icon: React.ReactNode, onClick?: () => void) => (
    <Card
      hoverable
      onClick={onClick}
      bodyStyle={{ padding: 16 }}
      style={{ borderRadius: 14 }}
    >
      <Space align="center" style={{ width: '100%', justifyContent: 'space-between' }}>
        <Space align="center">
          <div style={{
            width: 40, height: 40, borderRadius: 10, display: 'grid', placeItems: 'center',
            background: 'rgba(0,0,0,.04)'
          }}>
            {icon}
          </div>
          <Statistic title={<span style={{ fontWeight: 600 }}>{title}</span>} value={value} />
        </Space>
        <ArrowRightOutlined />
      </Space>
    </Card>
  );

  return (
    <div ref={wrapRef}>
      {/* 顶部统计 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}>
          {statCard('图书总数', countBooks, <BookOutlined />, () => navigate('/book/list'))}
        </Col>
        <Col xs={12} md={6}>
          {statCard('分类数量', countCats, <AppstoreOutlined />, () => navigate('/category/list'))}
        </Col>
        <Col xs={12} md={6}>
          {statCard('用户数量', countUsers, <TeamOutlined />, () => navigate('/user/list'))}
        </Col>
        <Col xs={12} md={6}>
          {statCard('借阅记录', countBorrows, <ShareAltOutlined />, () => navigate('/borrow/list'))}
        </Col>
      </Row>

      {/* 快捷入口 */}
      <Card bodyStyle={{ padding: 12 }} style={{ borderRadius: 14, marginBottom: 12 }}>
        <Space wrap>
          <Button icon={<PlusOutlined />} type="primary" onClick={() => navigate('/book/add')}>新增图书</Button>
          <Button icon={<FileTextOutlined />} onClick={() => navigate('/book/list')}>图书列表</Button>
          <Button icon={<PlusOutlined />} onClick={() => navigate('/category/add')}>新增分类</Button>
          <Button icon={<AppstoreOutlined />} onClick={() => navigate('/category/list')}>分类列表</Button>
          <Button icon={<ShareAltOutlined />} onClick={() => navigate('/borrow/add')}>新增借阅</Button>
          <Button icon={<ShareAltOutlined />} onClick={() => navigate('/borrow/list')}>借阅列表</Button>
          <Button icon={<UserOutlined />} onClick={() => navigate('/user/add')}>新增用户</Button>
          <Button icon={<TeamOutlined />} onClick={() => navigate('/user/list')}>用户列表</Button>
        </Space>
      </Card>

      {/* 最近数据 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <Card
            title={<Title level={5} style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>最近新增图书</Title>}
            bodyStyle={{ paddingTop: 12, paddingBottom: 8, maxHeight: listsMaxH, overflow: 'auto' }}
            loading={loading}
            style={{ borderRadius: 14 }}
            extra={<Button type="link" onClick={() => navigate('/book/list')}>更多</Button>}
          >
            <List
              itemLayout="horizontal"
              dataSource={recentBooks}
              renderItem={(b) => (
                <List.Item
                  onClick={() => navigate('/book/list')}
                  style={{ cursor: 'pointer' }}
                >
                  <List.Item.Meta
                    avatar={<Avatar shape="square" size={44} src={b.cover} />}
                    title={<span style={{ fontWeight: 700 }}>{b.name}</span>}
                    description={
                      <Space split={<span>|</span>} size={8}>
                        <Text type="secondary">{b.author || '—'}</Text>
                        <Text type="secondary">{b.category || '—'}</Text>
                        <Text type="secondary">{b.createdAt ? String(b.createdAt).slice(0, 10) : '—'}</Text>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col xs={24} md={12}>
          <Card
            title={<Title level={5} style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>最近借阅</Title>}
            bodyStyle={{ paddingTop: 12, paddingBottom: 8, maxHeight: listsMaxH, overflow: 'auto' }}
            loading={loading}
            style={{ borderRadius: 14 }}
            extra={<Button type="link" onClick={() => navigate('/borrow/list')}>更多</Button>}
          >
            <List
              itemLayout="horizontal"
              dataSource={recentBorrows}
              renderItem={(r) => (
                <List.Item
                  onClick={() => navigate('/borrow/list')}
                  style={{ cursor: 'pointer' }}
                >
                  <List.Item.Meta
                    avatar={<Avatar shape="square" size={44} src={r.book?.cover} />}
                    title={
                      <Space>
                        <span style={{ fontWeight: 700 }}>{r.book?.name || '（已删除）'}</span>
                        {statusTag(r.status)}
                      </Space>
                    }
                    description={
                      <Space split={<span>|</span>} size={8}>
                        <Text type="secondary">借阅人：{r.borrowerName || '—'}</Text>
                        <Text type="secondary">{r.borrowDate ? String(r.borrowDate).slice(0, 16).replace('T', ' ') : '—'}</Text>
                        {r.dueDate && <Text type="secondary">到期：{String(r.dueDate).slice(0, 10)}</Text>}
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default HomePage;
