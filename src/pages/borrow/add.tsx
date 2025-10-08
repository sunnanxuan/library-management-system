// src/pages/borrow/add.tsx
import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  Card, Form, Select, Space, Button, Typography, message,
} from 'antd';

const { Title, Text } = Typography;

const LS_BOOKS = 'books';
const LS_BORROWS = 'borrows';

type Book = {
  id: string;
  name: string;
  author: string;
  stock: number;
  category?: string;
  cover?: string;
  desc?: string;
  createdAt?: string;
};

type BorrowRecord = {
  id: string;
  bookId: string;
  bookName: string;
  author: string;
  borrower: string;
  status: 'borrowed';
  borrowAt: string; // YYYY-MM-DD HH:mm
};

type FormValues = {
  bookId?: string;
  borrower?: string;
};

const USER_OPTIONS = [
  { label: '张三', value: '张三' },
  { label: '李四', value: '李四' },
  { label: '王五', value: '王五' },
  { label: '赵六', value: '赵六' },
];

function readBooks(): Book[] {
  const raw = localStorage.getItem(LS_BOOKS);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Book[];
  } catch {
    return [];
  }
}

function saveBooks(list: Book[]) {
  localStorage.setItem(LS_BOOKS, JSON.stringify(list));
}

function appendBorrow(r: BorrowRecord) {
  const raw = localStorage.getItem(LS_BORROWS);
  const list = raw ? (JSON.parse(raw) as BorrowRecord[]) : [];
  localStorage.setItem(LS_BORROWS, JSON.stringify([r, ...list]));
}

const BorrowAddPage: React.FC = () => {
  const [form] = Form.useForm<FormValues>();
  const [submitting, setSubmitting] = useState(false);

  const books = useMemo(() => readBooks(), []);
  const bookOptions = useMemo(
    () =>
      books.map((b) => ({
        label: `${b.name} - ${b.author}（库存 ${b.stock}）`,
        value: b.id,
        disabled: b.stock <= 0,
      })),
    [books]
  );

  const selectedBookId = Form.useWatch('bookId', form);
  const selectedBook = useMemo(
    () => books.find((b) => b.id === selectedBookId),
    [books, selectedBookId]
  );
  const stock = selectedBook?.stock ?? 0;
  const canSubmit = !!selectedBookId && !!form.getFieldValue('borrower') && stock > 0;

  // ---------------- 关键：让白色区域（Card）刚好铺满页面 ----------------
  const wrapRef = useRef<HTMLDivElement>(null);
  const [bodyMinH, setBodyMinH] = useState<number>(520);
  useEffect(() => {
    const calc = () => {
      const top = wrapRef.current?.getBoundingClientRect().top ?? 0;
      const BOTTOM_GAP = 90; // 底部留一点呼吸空间
      const h = Math.max(320, Math.floor(window.innerHeight - top - BOTTOM_GAP));
      setBodyMinH(h);
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);
  // -------------------------------------------------------------------

  const onFinish = async (values: FormValues) => {
    if (!values.bookId || !values.borrower) return;
    const book = books.find((b) => b.id === values.bookId);
    if (!book) return message.error('未找到所选图书');
    if (book.stock <= 0) return message.warning('库存不足，无法借阅');

    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mi = String(now.getMinutes()).padStart(2, '0');
    const borrowAt = `${yyyy}-${mm}-${dd} ${hh}:${mi}`;

    const record: BorrowRecord = {
      id: String(Date.now()),
      bookId: book.id,
      bookName: book.name,
      author: book.author,
      borrower: values.borrower,
      status: 'borrowed',
      borrowAt,
    };

    try {
      setSubmitting(true);
      appendBorrow(record);
      const newBooks = books.map((b) =>
        b.id === book.id ? { ...b, stock: Math.max(0, (b.stock || 0) - 1) } : b
      );
      saveBooks(newBooks);
      message.success('创建成功');
      form.resetFields();
    } catch (e: any) {
      message.error(`创建失败：${e?.message || e}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div ref={wrapRef}>
      <Card
        title={<Title level={5} style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>借阅添加</Title>}
        bodyStyle={{
          paddingTop: 12,
          paddingBottom: 12,
          minHeight: bodyMinH,           // ← 让白色卡片刚好铺满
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
              showSearch
              optionFilterProp="label"
            />
          </Form.Item>

          <Form.Item
            label="借阅用户"
            name="borrower"
            rules={[{ required: true, message: '请选择用户' }]}
            style={{ marginBottom: 10 }}
          >
            <Select placeholder="请选择" options={USER_OPTIONS} />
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
                  htmlType="submit"
                  disabled={!canSubmit}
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
