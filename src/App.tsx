// src/App.tsx
import React from 'react';
import 'antd/dist/reset.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import LoginPage from './pages/login';
import AppLayout from './components/layout';
import { BookListPage, BookAddPage } from './pages/book';
import { BorrowListPage, BorrowAddPage } from './pages/borrow';
import { CategoryListPage, CategoryAddPage } from './pages/category';
import { UserListPage, UserAddPage } from './pages/user';
import HomePage from './pages/home/index';

type RequireAuthProps = { children: React.ReactElement };

// 开发阶段免登录（满足任一条件即放行）
const getBypass = () =>
  process.env.NODE_ENV === 'development' ||
  process.env.REACT_APP_BYPASS_AUTH === '1' ||
  localStorage.getItem('bypassAuth') === '1';

const RequireAuth: React.FC<RequireAuthProps> = ({ children }) => {
  if (getBypass()) return children;
  const loggedIn = !!localStorage.getItem('auth');
  return loggedIn ? children : <Navigate to="/login" replace />;
};

const App: React.FC = () => {
  const bypass = getBypass();

  return (
    <BrowserRouter>
      <Routes>
        {/* 登录页 */}
        <Route
          path="/login"
          element={bypass ? <Navigate to="/book/list" replace /> : <LoginPage />}
        />

        {/* 统一布局：所有业务页作为子路由渲染在 <AppLayout/> 的 <Outlet/> 中 */}
        <Route
          path="/"
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          {/* 默认跳转到 /book/list */}
          <Route index element={<Navigate to="book/list" replace />} />

          {/* 图书模块 */}
          <Route path="book">
            <Route path="list" element={<BookListPage />} />
            <Route path="add" element={<BookAddPage />} />
            <Route path="edit/:id" element={<BookAddPage />} />
          </Route>

          {/* 借阅模块 —— 现在在布局里 */}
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

          <Route path="/home" element={<HomePage />} />

        </Route>

        {/* 兜底 */}
        <Route path="*" element={<Navigate to="/book/list" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
