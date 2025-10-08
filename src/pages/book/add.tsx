// src/pages/book/add.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  Card, Form, Input, Cascader, DatePicker, InputNumber,
  Button, Space, Typography, Modal, Image, message, Upload, notification,
} from 'antd';
import type { UploadFile } from 'antd/es/upload/interface';
import { EyeOutlined, PlusOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import { useNavigate, useParams } from 'react-router-dom';

const { Title } = Typography;

// 读 .env 的 REACT_APP_API_BASE，兜底为本地后端
const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000/api';

type AddBookForm = {
  name: string;
  author: string;
  /** 级联选择结果，如 ['文学','外国文学','小说']，允许任意长度（1~3） */
  categoryPath?: string[];
  cover?: string;        // 上传成功后保存后端返回的 URL
  publishDate?: Dayjs;
  stock?: number;
  desc?: string;
};

type Category = {
  id: string;
  name: string;
  level: number;   // 1/2/3
  parent?: string; // 父级分类名称
  createdAt: string;
};

type CascaderOption = {
  value: string;
  label: string;
  children?: CascaderOption[];
};

type BookDetail = {
  _id: string;
  name: string;
  author: string;
  category?: string;     // 后端存的是最后一级名称
  cover?: string;        // 可能是 GridFS 直链 /files/:id 或外链
  publishDate?: string;  // YYYY-MM-DD
  stock?: number;
  desc?: string;
  createdAt?: string;
};

const BookAddPage: React.FC = () => {
  const navigate = useNavigate();
  const params = useParams<{ id: string }>();
  const isEdit = !!params.id; // 有 id 就是编辑
  const [form] = Form.useForm<AddBookForm>();

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // ✅ notification 上下文（确保一定能弹出）
  const [api, contextHolder] = notification.useNotification();

  // 分类下拉（从后端取）
  const [catLoading, setCatLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);

  // 上传控件状态（仅展示用，最终以 form 的 cover 字段为准）
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  /** 加载分类 */
  const fetchCategories = async () => {
    try {
      setCatLoading(true);
      const res = await fetch(`${API_BASE}/categories`);
      if (!res.ok) throw new Error(await res.text());
      const list: Category[] = await res.json();
      setCategories(list);
    } catch (e: any) {
      message.error(`加载分类失败：${e?.message || e}`);
    } finally {
      setCatLoading(false);
    }
  };

  /** 加载图书详情（编辑时） */
  const fetchDetail = async (id: string) => {
    try {
      setLoadingDetail(true);
      const res = await fetch(`${API_BASE}/books/${id}`);
      if (!res.ok) throw new Error(await res.text());
      const detail: BookDetail = await res.json();

      // 由于后端只保存了“最后一级分类名称”，这里把级联回填为 [category] 即可
      const categoryPath = detail.category ? [detail.category] : undefined;

      form.setFieldsValue({
        name: detail.name,
        author: detail.author,
        categoryPath,
        cover: detail.cover,
        stock: detail.stock ?? 0,
        desc: detail.desc,
        // publishDate 在后端是字符串（YYYY-MM-DD），这里就不回填 Dayjs 了（也可用 dayjs(detail.publishDate)）
      });

      // 如果有封面，展示在 Upload 中
      if (detail.cover) {
        setFileList([{
          uid: '-1',
          name: 'cover',
          status: 'done',
          url: detail.cover,
        }]);
      } else {
        setFileList([]);
      }
    } catch (e: any) {
      message.error(`加载图书详情失败：${e?.message || e}`);
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (isEdit && params.id) {
      fetchDetail(params.id);
    }
  }, [isEdit, params.id]);

  /** 把扁平的分类（name/level/parent）构造成级联选项 */
  const cascaderOptions: CascaderOption[] = useMemo(() => {
    const lv1 = categories
      .filter(c => c.level === 1)
      .map(c => ({ value: c.name, label: c.name, children: [] as CascaderOption[] }));
    const mapLv1 = new Map<string, CascaderOption>(lv1.map(n => [n.value, n]));

    const lv2 = categories
      .filter(c => c.level === 2)
      .map(c => ({ value: c.name, label: c.name, children: [] as CascaderOption[] }));
    const mapLv2 = new Map<string, CascaderOption>(lv2.map(n => [n.value, n]));

    // 连接 2 -> 1
    for (const c of categories.filter(c => c.level === 2)) {
      const p = c.parent && mapLv1.get(c.parent);
      if (p) p.children!.push(mapLv2.get(c.name)!);
    }
    // 3 级
    for (const c of categories.filter(c => c.level === 3)) {
      const node: CascaderOption = { value: c.name, label: c.name };
      const p = c.parent && mapLv2.get(c.parent);
      if (p) (p.children ||= []).push(node);
    }
    return lv1;
  }, [categories]);

  /** 封面“URL 预览” */
  const onPreviewClick = () => {
    const url = form.getFieldValue('cover');
    if (!url) {
      message.warning('请先上传图片或输入封面 URL');
      return;
    }
    setPreviewUrl(url);
    setPreviewOpen(true);
  };

  /** 上传前检查 */
  const beforeUpload = (file: File) => {
    const isImg = /image\/(png|jpeg|jpg|webp)/.test(file.type);
    if (!isImg) {
      message.error('仅支持 PNG/JPG/JPEG/WEBP 图片');
      return Upload.LIST_IGNORE;
    }
    const isLt5M = file.size / 1024 / 1024 < 5;
    if (!isLt5M) {
      message.error('图片需小于 5MB');
      return Upload.LIST_IGNORE;
    }
    return true;
  };

  /** 上传状态变化：成功后把返回的 url 写入 form.cover */
  const onUploadChange: Parameters<typeof Upload>[0]['onChange'] = ({ file, fileList }) => {
    setFileList(fileList.slice(-1)); // 仅保留 1 张
    if (file.status === 'done') {
      const url = (file.response && (file.response.url || file.response.data?.url)) as string | undefined;
      if (url) {
        form.setFieldsValue({ cover: url });
        message.success('图片上传成功');
      }
    } else if (file.status === 'error') {
      message.error('图片上传失败');
    }
  };

  /** 提交：把 category 取选中的最后一级名称；编辑则走 PUT */
  const onFinish = async (values: AddBookForm) => {
    const category =
      values.categoryPath && values.categoryPath.length
        ? values.categoryPath[values.categoryPath.length - 1]
        : undefined;

    if (!category) {
      message.warning('请选择分类（可选 1/2/3 级任意一级）');
      return;
    }

    const payload = {
      name: values.name,
      author: values.author,
      category,                                     // 传最后一级名称到后端
      cover: values.cover,
      publishDate: values.publishDate?.format('YYYY-MM-DD'),
      stock: values.stock ?? 0,
      desc: values.desc,
    };

    try {
      setSubmitting(true);

      const url = isEdit && params.id
        ? `${API_BASE}/books/${params.id}`
        : `${API_BASE}/books`;

      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(await res.text());

      // ✅ 明显提示（带跳转按钮）
      api.success({
        message: isEdit ? '保存成功' : '添加成功',
        description: `图书「${payload.name}」已${isEdit ? '更新' : '创建'}`,
        placement: 'topRight',
        duration: 2.5,
        btn: (
          <Button type="link" size="small" onClick={() => navigate('/book/list')}>
            去图书列表
          </Button>
        ),
      });
      message.success(isEdit ? '保存成功' : '创建成功');

      if (!isEdit) {
        form.resetFields();
        setFileList([]);
      }
    } catch (e: any) {
      message.error(`${isEdit ? '保存失败' : '创建失败'}：${e?.message || e}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card
      title={
        <Title level={5} style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>
          {isEdit ? '图书编辑' : '图书添加'}
        </Title>
      }
      bodyStyle={{ paddingTop: 16, paddingBottom: 16 }}
      loading={loadingDetail}
    >
      {/* 🔔 必须渲染在页面里，notification 才能工作 */}
      {contextHolder}

      <Form<AddBookForm>
        form={form}
        layout="horizontal"
        colon
        labelCol={{ flex: '90px' }}
        wrapperCol={{ span: 20 }}
        onFinish={onFinish}
        style={{ maxWidth: 900, margin: '0 auto' }}
      >
        <Form.Item label="名称" name="name" rules={[{ required: true, message: '请输入书名' }]}>
          <Input placeholder="请输入" />
        </Form.Item>

        <Form.Item label="作者" name="author" rules={[{ required: true, message: '请输入作者' }]}>
          <Input placeholder="请输入" />
        </Form.Item>

        {/* 级联分类：允许选 1/2/3 级任意一级 */}
        <Form.Item
          label="分类"
          name="categoryPath"
          rules={[{ required: true, message: '请选择分类（1/2/3 级均可）' }]}
        >
          <Cascader
            options={cascaderOptions}
            loading={catLoading}
            placeholder="请选择分类（可选 1/2/3 级任意一级）"
            changeOnSelect           // 允许点中非叶子节点
            showSearch
          />
        </Form.Item>

        {/* 图片上传：上传成功后自动把 URL 写入 cover 字段 */}
        <Form.Item label="封面">
          <Space align="start" style={{ width: '100%' }}>
            <Upload
              name="file"
              action={`${API_BASE}/upload/image`}
              listType="picture-card"
              maxCount={1}
              fileList={fileList}
              beforeUpload={beforeUpload}
              onChange={onUploadChange}
            >
              {fileList.length >= 1 ? null : (
                <div>
                  <PlusOutlined />
                  <div style={{ marginTop: 8 }}>上传</div>
                </div>
              )}
            </Upload>

            <div style={{ flex: 1, minWidth: 220 }}>
              {/* 覆盖 URL（可选显示/编辑） */}
              <Form.Item name="cover" style={{ marginBottom: 8 }}>
                <Input placeholder="或粘贴图片 URL" />
              </Form.Item>
              <Button onClick={onPreviewClick} icon={<EyeOutlined />}>
                预览
              </Button>
            </div>
          </Space>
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

        <Form.Item label=" " colon={false}>
          <div style={{ textAlign: 'center' }}>
            <Space>
              <Button onClick={() => navigate(-1)}>返回</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                {isEdit ? '保存' : '创建'}
              </Button>
            </Space>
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
          <Image src={previewUrl} alt="封面预览" style={{ maxHeight: '60vh', objectFit: 'contain' }} />
        ) : null}
      </Modal>
    </Card>
  );
};

export default BookAddPage;
