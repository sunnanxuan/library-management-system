// src/pages/borrow/add.tsx
import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  Card, Form, Select, Space, Button, Typography, message, DatePicker,
} from 'antd';
import type { Dayjs } from 'dayjs';
  import dayjs from 'dayjs';

const { Title, Text } = Typography;

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000/api';

type Book = {
  id?: string;
  _id?: string;
  name: string;
  author: string;
  stock?: number;
  category?: string;
  cover?: string;
  desc?: string;
  createdAt?: string;
};

type FormValues = {
  bookId?: string;
  borrower?: string;
  dueDate?: Dayjs;
};

const USER_OPTIONS = [
  { label: '张三', value: '张三' },
  { label: '李四', value: '李四' },
  { label: '王五', value: '王五' },
  { label: '赵六', value: '赵六' },
];

const BorrowAddPage: React.FC = () => {
  const [form] = Form.useForm<FormValues>();
  const [submitting, setSubmitting] = useState(false);

  // ===== 加载图书 =====
  const [loadingBooks, setLoadingBooks] = useState(false);
  const [books, setBooks] = useState<Book[]>([]);

  const fetchBooks = async () => {
    try {
      setLoadingBooks(true);
      const res = await fetch(`${API_BASE}/books`);
      if (!res.ok) throw new Error(await res.text());
      const list: Book[] = await res.json();

      // 规范化
      const normalized = list
        .map((b) => {
          const rawId = (b as any).id ?? (b as any)._id;
          if (!rawId) return null;
          return {
            ...b,
            id: String(rawId),
            stock: Number((b as any).stock ?? 0),
          } as Book;
        })
        .filter(Boolean) as Book[];

      setBooks(normalized);
    } catch (e: any) {
      message.error(`加载图书失败：${e?.message || e}`);
    } finally {
      setLoadingBooks(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const bookOptions = useMemo(
    () =>
      books.map((b) => ({
        label: `${b.name} - ${b.author}（库存 ${b.stock ?? 0}）`,
        value: b.id!, // 现在一定存在
      })),
    [books]
  );

  // 当前选择 & 库存
  const selectedBookId = Form.useWatch('bookId', form);
  const selectedBook = useMemo(
    () => books.find((b) => b.id === selectedBookId),
    [books, selectedBookId]
  );
  const stock = selectedBook?.stock ?? 0;

  // 让 Card 铺满
  const wrapRef = useRef<HTMLDivElement>(null);
  const [bodyMinH, setBodyMinH] = useState<number>(520);
  useEffect(() => {
    const calc = () => {
      const top = wrapRef.current?.getBoundingClientRect().top ?? 0;
      const BOTTOM_GAP = 90;
      setBodyMinH(Math.max(320, Math.floor(window.innerHeight - top - BOTTOM_GAP)));
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);

  // ✅ 只有“已选书且库存为 0”禁用；否则都可点击
  const disableSubmit = !!selectedBook && stock === 0;

  // 提交
  const onFinish = async (values: FormValues) => {
    // 并发保护：正在提交时，直接忽略
    if (submitting) return;

    if (!values.bookId || !values.borrower) {
      message.error('请完善表单后再创建');
      return;
    }

    const due = (values.dueDate || dayjs().add(30, 'day')).format('YYYY-MM-DD');

    try {
      setSubmitting(true);
      const res = await fetch(`${API_BASE}/borrows`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId: values.bookId,
          borrowerName: values.borrower,
          quantity: 1,
          dueDate: due,
        }),
      });
      if (!res.ok) throw new Error(await res.text());

      message.success('创建成功');
      form.resetFields();
      fetchBooks(); // 刷新库存
    } catch (e: any) {
      message.error(`创建失败：${e?.message || e}`);
    } finally {
      setSubmitting(false);
    }
  };

  const onFinishFailed = () => {
    message.error('请完善表单后再创建');
  };

  return (
    <div ref={wrapRef}>
      <Card
        title={<Title level={5} style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>借阅添加</Title>}
        bodyStyle={{
          paddingTop: 12,
          paddingBottom: 12,
          minHeight: bodyMinH,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Form<FormValues>
          form={form}
          layout="horizontal"
          size="small"
          colon
          labelCol={{ flex: '90px' }}
          wrapperCol={{ span: 20 }}
          onFinish={onFinish}
          onFinishFailed={onFinishFailed}
          style={{ maxWidth: 720, margin: '0 auto', width: '100%' }}
        >
          <Form.Item
            label="书籍名称"
            name="bookId"
            rules={[{ required: true, message: '请选择书籍' }]}
            style={{ marginBottom: 10 }}
          >
            <Select
              placeholder="请选择"
              options={bookOptions}
              loading={loadingBooks}
              showSearch
              optionFilterProp="label"
              allowClear
            />
          </Form.Item>

          <Form.Item
            label="借阅用户"
            name="borrower"
            rules={[{ required: true, message: '请选择用户' }]}
            style={{ marginBottom: 10 }}
          >
            <Select placeholder="请选择" options={USER_OPTIONS} allowClear />
          </Form.Item>

          <Form.Item
            label="到期日期"
            name="dueDate"
            tooltip="不选择则默认 30 天后到期"
            style={{ marginBottom: 10 }}
          >
            <DatePicker style={{ width: 200 }} />
          </Form.Item>

          <Form.Item label="书籍库存" colon style={{ marginBottom: 16 }}>
            <Text strong>{stock}</Text>
            {selectedBook && stock === 0 ? (
              <Text type="danger" style={{ marginLeft: 8 }}>库存不足</Text>
            ) : null}
          </Form.Item>

          <Form.Item label=" " colon={false} style={{ marginBottom: 0 }}>
            <div style={{ textAlign: 'center' }}>
              <Space>
                <Button
                  type="primary"
                  htmlType="submit"   // ✅ 仅保留这一种提交方式
                  disabled={disableSubmit}
                  title={disableSubmit ? '库存为 0，无法创建' : undefined}
                  loading={submitting}
                >
                  创建
                </Button>
              </Space>
            </div>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default BorrowAddPage;
