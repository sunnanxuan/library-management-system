// src/App.tsx
import React from 'react';
import 'antd/dist/reset.css';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';

import LoginPage from './pages/login';
import AppLayout from './components/layout';
import { BookListPage, BookAddPage } from './pages/book';
import { BorrowListPage, BorrowAddPage } from './pages/borrow';
import { CategoryListPage, CategoryAddPage } from './pages/category';
import { UserListPage, UserAddPage } from './pages/user';
import HomePage from './pages/home';
import ReaderBookList from './pages/reader'; // 普通用户只读页面

// ============== 工具函数 ==============
type Role = 'admin' | 'user';
type AuthObj = { token?: string; user?: { role?: Role } } | null;

// ✅ 仅在你“明确打开”时才绕过登录
const getBypass = () =>
  process.env.REACT_APP_BYPASS_AUTH === '1' ||
  localStorage.getItem('bypassAuth') === '1';

const readAuth = (): AuthObj => {
  const raw = localStorage.getItem('auth');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    // 兼容旧逻辑（仅存 '1'）
    return { token: raw, user: { role: 'user' } };
  }
};

const isLoggedIn = () => !!localStorage.getItem('auth');
const getRole = (): Role | undefined => readAuth()?.user?.role as Role | undefined;

// ============== 路由守卫 ==============
type GuardProps = {
  children: React.ReactElement;
  roles?: Role[]; // 允许的角色。不传则只校验“已登录”
};

const RequireAuth: React.FC<GuardProps> = ({ children, roles }) => {
  const location = useLocation();

  if (getBypass()) return children;

  if (!isLoggedIn()) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!roles || roles.length === 0) return children;

  const role = getRole() || 'user';
  if (roles.includes(role)) return children;

  return <Navigate to={role === 'admin' ? '/home' : '/reader'} replace />;
};

// 登录后默认去哪里（用于兜底重定向）
const DefaultAfterLogin: React.FC = () => {
  if (getBypass()) return <Navigate to="/home" replace />;
  if (!isLoggedIn()) return <Navigate to="/login" replace />;
  const role = getRole() || 'user';
  return <Navigate to={role === 'admin' ? '/home' : '/reader'} replace />;
};

// =====================================

const App: React.FC = () => {
  const bypass = getBypass();

  return (
    <BrowserRouter>
      <Routes>
        {/* 登录页：bypass 时直接进 /home；否则展示登录页 */}
        <Route
          path="/login"
          element={bypass ? <Navigate to="/home" replace /> : <LoginPage />}
        />

        {/* 普通用户只读页面（登录即可访问，admin/user 都可） */}
        <Route
          path="/reader"
          element={
            <RequireAuth roles={['admin', 'user']}>
              <ReaderBookList />
            </RequireAuth>
          }
        />

        {/* 管理后台（仅管理员可访问）—— 统一布局在 AppLayout 的 <Outlet/> 中 */}
        <Route
          path="/"
          element={
            <RequireAuth roles={['admin']}>
              <AppLayout />
            </RequireAuth>
          }
        >
          {/* 默认跳到 /home */}
          <Route index element={<Navigate to="home" replace />} />

          {/* 首页 */}
          <Route path="home" element={<HomePage />} />

          {/* 图书模块 */}
          <Route path="book">
            <Route path="list" element={<BookListPage />} />
            <Route path="add" element={<BookAddPage />} />
            <Route path="edit/:id" element={<BookAddPage />} />
          </Route>

          {/* 借阅模块 */}
          <Route path="borrow">
            <Route path="list" element={<BorrowListPage />} />
            <Route path="add" element={<BorrowAddPage />} />
          </Route>

          {/* 分类模块 */}
          <Route path="category">
            <Route path="list" element={<CategoryListPage />} />
            <Route path="add" element={<CategoryAddPage />} />
          </Route>

          {/* 用户模块 */}
          <Route path="user">
            <Route path="list" element={<UserListPage />} />
            <Route path="add" element={<UserAddPage />} />
          </Route>
        </Route>

        {/* 兜底：按角色分流或回登录 */}
        <Route path="*" element={<DefaultAfterLogin />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
