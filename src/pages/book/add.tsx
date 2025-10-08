// src/pages/book/add.tsx
import React, { useState } from 'react';
import {
  Card,
  Form,
  Input,
  Select,
  DatePicker,
  InputNumber,
  Button,
  Space,
  Typography,
  Modal,
  Image,
  message,
} from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';

const { Title } = Typography;

type AddBookForm = {
  name: string;
  author: string;
  category: string;
  cover?: string;
  publishDate?: Dayjs;
  stock?: number;
  desc?: string;
};

const CATEGORY_OPTIONS = [
  { label: '文学', value: '文学' },
  { label: '历史', value: '历史' },
  { label: '计算机', value: '计算机' },
  { label: '管理', value: '管理' },
  { label: '其他', value: '其他' },
];

const BookAddPage: React.FC = () => {
  const [form] = Form.useForm<AddBookForm>();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>('');

  const handlePreview = () => {
    const url = form.getFieldValue('cover');
    if (!url) {
      message.warning('请先输入封面图片的 URL');
      return;
    }
    setPreviewUrl(url);
    setPreviewOpen(true);
  };

  const onFinish = (values: AddBookForm) => {
    const payload = {
      ...values,
      publishDate: values.publishDate?.format('YYYY-MM-DD'),
    };
    // 这里可以发请求：await api.createBook(payload)
    console.log('创建图书：', payload);
    message.success('创建成功');
    form.resetFields();
  };

  return (
    <Card
      title={
        <Title level={5} style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>
          图书添加
        </Title>
      }
      bodyStyle={{ paddingTop: 16, paddingBottom: 16 }}
    >
      <Form<AddBookForm>
        form={form}
        layout="horizontal"
        colon
        labelCol={{ flex: '90px' }}                 // 左侧标签宽度
        wrapperCol={{ span: 20 }}
        onFinish={onFinish}
        style={{ maxWidth: 900, margin: '0 auto' }} // 居中、限制整体宽度
      >
        <Form.Item
          label="名称"
          name="name"
          rules={[{ required: true, message: '请输入书名' }]}
        >
          <Input placeholder="请输入" />
        </Form.Item>

        <Form.Item
          label="作者"
          name="author"
          rules={[{ required: true, message: '请输入作者' }]}
        >
          <Input placeholder="请输入" />
        </Form.Item>

        <Form.Item
          label="分类"
          name="category"
          rules={[{ required: true, message: '请选择分类' }]}
        >
          <Select placeholder="请选择" options={CATEGORY_OPTIONS} />
        </Form.Item>

        <Form.Item label="封面">
          <Space.Compact style={{ width: '100%' }}>
            <Form.Item name="cover" noStyle>
              <Input placeholder="图片 URL" />
            </Form.Item>
            <Button onClick={handlePreview} icon={<EyeOutlined />}>
              预览
            </Button>
          </Space.Compact>
        </Form.Item>

        <Form.Item label="出版日期" name="publishDate">
          <DatePicker style={{ width: '100%' }} placeholder="请选择日期" />
        </Form.Item>

        <Form.Item label="库存" name="stock">
          <InputNumber min={0} style={{ width: 200 }} placeholder="数量" />
        </Form.Item>

        <Form.Item label="描述" name="desc">
          <Input.TextArea rows={3} placeholder="简要介绍该图书..." />
        </Form.Item>

        {/* 提交按钮，居中显示 */}
        <Form.Item label=" " colon={false}>
          <div style={{ textAlign: 'center' }}>
            <Button type="primary" htmlType="submit">
              创建
            </Button>
          </div>
        </Form.Item>
      </Form>

      {/* 封面预览弹窗 */}
      <Modal
        title="封面预览"
        open={previewOpen}
        onCancel={() => setPreviewOpen(false)}
        footer={null}
        width={520}
      >
        {previewUrl ? (
          <Image
            src={previewUrl}
            alt="封面预览"
            style={{ maxHeight: '60vh', objectFit: 'contain' }}
          />
        ) : null}
      </Modal>
    </Card>
  );
};

export default BookAddPage;
