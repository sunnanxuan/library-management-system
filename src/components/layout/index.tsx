// src/components/layout/index.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  Layout, Menu, Breadcrumb, theme, Button, Dropdown, Space, Typography,
} from 'antd';
import type { MenuProps } from 'antd';
import {
  BookOutlined, TeamOutlined, FileSearchOutlined,
  AppstoreOutlined, PlusOutlined, UnorderedListOutlined,
  MenuFoldOutlined, MenuUnfoldOutlined, UserOutlined,
} from '@ant-design/icons';
import { useLocation, useNavigate, Outlet } from 'react-router-dom';

const { Header, Sider, Content } = Layout;
const { Title } = Typography;

type Key = string;

const menuItems: MenuProps['items'] = [
  {
    key: '/book',
    label: '图书',
    icon: <BookOutlined />,
    children: [
      { key: '/book/list', icon: <UnorderedListOutlined />, label: '图书列表' },
      { key: '/book/add', icon: <PlusOutlined />, label: '图书添加' },
    ],
  },
  {
    key: '/borrow',
    label: '借阅',
    icon: <FileSearchOutlined />,
    children: [
      { key: '/borrow/list', icon: <UnorderedListOutlined />, label: '借阅列表' },
      { key: '/borrow/add',  icon: <PlusOutlined />, label: '书籍借阅' }, 
    ],
  },
  {
    key: '/category',
    icon: <AppstoreOutlined />,
    label: '分类管理',
    children: [
      { key: '/category/list', icon: <UnorderedListOutlined />, label: '分类列表' },
      { key: '/category/add',  icon: <PlusOutlined />, label: '分类添加' }, 
    ],
  },
  {
    key: '/user',
    label: '用户',
    icon: <TeamOutlined />,
    children: [
      { key: '/user/list', icon: <UnorderedListOutlined />, label: '用户列表' },
      { key: '/user/add', icon: <PlusOutlined />, label: '用户添加' },
    ],
  },
];

function getLabel(node: NonNullable<MenuProps['items']>[number] | undefined): string {
  if (!node) return '';
  const raw = (node as any).label;
  if (typeof raw === 'string') return raw;
  if (raw && typeof raw === 'object' && 'props' in raw) return (raw as any).props?.children ?? '';
  return '';
}

function findTrails(
  items: NonNullable<MenuProps['items']>,
  activeKey: string,
  keyTrail: string[] = [],
  labelTrail: string[] = []
): { keyTrail: string[]; labelTrail: string[] } | null {
  for (const item of items) {
    if (!item) continue;
    const isGroup = (item as any).type === 'group';
    const k = (item as any).key as string | undefined;
    const l = getLabel(item);
    const nextKeyTrail = isGroup ? keyTrail : (k ? [...keyTrail, k] : keyTrail);
    const nextLabelTrail = isGroup ? labelTrail : (l ? [...labelTrail, l] : labelTrail);

    if (k === activeKey) return { keyTrail: nextKeyTrail, labelTrail: nextLabelTrail };

    const children = (item as any).children as any[] | undefined;
    if (children && children.length) {
      const found = findTrails(children, activeKey, nextKeyTrail, nextLabelTrail);
      if (found) return found;
    }
  }
  return null;
}

const AppLayout: React.FC = () => {
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();

  const navigate = useNavigate();
  const { pathname } = useLocation();

  const activeKey = pathname;

  const computedOpenKeys = useMemo(() => {
    const trails = findTrails(menuItems!, activeKey);
    return trails ? trails.keyTrail.slice(0, -1) : [];
  }, [activeKey]);

  const [collapsed, setCollapsed] = useState(false);
  const [openKeys, setOpenKeys] = useState<string[]>(computedOpenKeys);
  useEffect(() => setOpenKeys(computedOpenKeys), [computedOpenKeys]);

  const breadcrumbItems = useMemo(() => {
    const trails = findTrails(menuItems!, activeKey);
    const labels = trails?.labelTrail ?? [];
    return [{ title: '首页' }, ...labels.map((t, i) => ({ title: t, key: `${t}-${i}` }))];
  }, [activeKey]);

  const onMenuClick: MenuProps['onClick'] = ({ key }) => {
    navigate(key as string);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const userMenu: MenuProps['items'] = [
    { key: 'profile', label: '个人资料' },
    { key: 'divider', type: 'divider' },
    {
      key: 'logout',
      label: '退出登录',
      onClick: () => {
        localStorage.removeItem('auth');
        navigate('/login', { replace: true });
      },
    },
  ];

  const goHome = () => navigate('/home');

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={(c) => {
          setCollapsed(c);
          if (c) setOpenKeys([]);
          else setOpenKeys(computedOpenKeys);
        }}
        width={220}
        style={{ background: '#fff' }}
      >
        {/* 顶部 Logo/标题 —— 点击回到首页 */}
        <div
          role="button"
          tabIndex={0}
          onClick={goHome}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') goHome();
          }}
          style={{
            height: 56,
            paddingInline: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            borderBottom: '1px solid #f0f0f0',
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <BookOutlined style={{ fontSize: 20, color: '#1677ff' }} />
          {!collapsed && <Title level={5} style={{ margin: 0 }}>图书管理系统</Title>}
        </div>

        <Menu
          mode="inline"
          items={menuItems}
          selectedKeys={[activeKey]}
          openKeys={openKeys}
          onOpenChange={(keys) => setOpenKeys(keys as string[])}
          onClick={onMenuClick}
          style={{ borderInlineEnd: 0, padding: 8 }}
        />
      </Sider>

      <Layout>
        <Header
          style={{
            background: colorBgContainer,
            padding: '0 16px',
            borderBottom: '1px solid #f0f0f0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', height: '100%', justifyContent: 'space-between' }}>
            <Space>
              <Button
                type="text"
                icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                onClick={() => setCollapsed((v) => !v)}
              />
              <Breadcrumb items={breadcrumbItems} />
            </Space>

            <Dropdown menu={{ items: userMenu }}>
              <Space style={{ cursor: 'pointer' }}>
                <UserOutlined />
                管理员
              </Space>
            </Dropdown>
          </div>
        </Header>

        <Content style={{ margin: 16 }}>
          <div
            style={{
              padding: 16,
              minHeight: 360,
              background: colorBgContainer,
              borderRadius: borderRadiusLG,
            }}
          >
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
};

export default AppLayout;
