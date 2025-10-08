// src/pages/home.tsx
import React from 'react';
import { Card, Typography } from 'antd';

const { Text } = Typography;

const HomePage: React.FC = () => {
  return (
    <Card title="首页">
      <Text type="secondary">这里是“首页”内容占位。</Text>
    </Card>
  );
};

export default HomePage;
