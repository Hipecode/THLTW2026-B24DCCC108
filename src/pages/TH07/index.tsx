```tsx
import React, { useEffect, useMemo, useState } from "react";
import {
  Layout,
  Menu,
  Card,
  Tag,
  Input,
  Pagination,
  Typography,
  Button,
  Table,
  Modal,
  Form,
  Select,
  Popconfirm,
  Avatar,
} from "antd";
import { marked } from "marked";
import dayjs from "dayjs";
import debounce from "lodash/debounce";

const { Header, Content } = Layout;
const { Title, Paragraph, Text } = Typography;
const { Option } = Select;

type PostStatus = "draft" | "published";

interface Post {
  id: string;
  title: string;
  slug: string;
  content: string;
  thumbnail: string;
  tags: string[];
  status: PostStatus;
  createdAt: string;
  views: number;
  author: string;
}

const STORAGE_KEY = "BLOG_POSTS";
const TAG_KEY = "BLOG_TAGS";

const DEFAULT_AUTHOR = "Bùi Hoàng Hiệp";

const getPosts = (): Post[] =>
  JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

const savePosts = (posts: Post[]) =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));

const getTags = (): string[] =>
  JSON.parse(localStorage.getItem(TAG_KEY) || "[]");

const saveTags = (tags: string[]) =>
  localStorage.setItem(TAG_KEY, JSON.stringify(tags));

export default function App() {
  const [page, setPage] = useState("home");
  const [posts, setPosts] = useState<Post[]>(getPosts());
  const [tags, setTags] = useState<string[]>(getTags());
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  // search + filter home
  const [keyword, setKeyword] = useState("");
  const [filterTag, setFilterTag] = useState<string | null>(null);

  const debouncedSearch = useMemo(
    () => debounce((v) => setKeyword(v), 300),
    []
  );

  useEffect(() => savePosts(posts), [posts]);
  useEffect(() => saveTags(tags), [tags]);

  // ================= HOME =================
  const filteredPosts = posts.filter((p) => {
    if (p.status !== "published") return false;
    if (filterTag && !p.tags.includes(filterTag)) return false;
    if (keyword && !p.title.toLowerCase().includes(keyword.toLowerCase()))
      return false;
    return true;
  });

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 9;

  const paginatedPosts = filteredPosts.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // ================= ADMIN FILTER =================
  const [adminSearch, setAdminSearch] = useState("");
  const [adminStatus, setAdminStatus] = useState<PostStatus | "all">("all");

  const adminFiltered = posts.filter((p) => {
    if (adminStatus !== "all" && p.status !== adminStatus) return false;
    if (adminSearch && !p.title.toLowerCase().includes(adminSearch.toLowerCase()))
      return false;
    return true;
  });

  // ================= CRUD =================
  const [openModal, setOpenModal] = useState(false);
  const [editing, setEditing] = useState<Post | null>(null);
  const [form] = Form.useForm();

  const handleSave = () => {
    form.validateFields().then((values) => {
      if (editing) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === editing.id ? { ...editing, ...values } : p
          )
        );
      } else {
        const newPost: Post = {
          id: Date.now().toString(),
          createdAt: "2026-04-21",
          views: 0,
          author: DEFAULT_AUTHOR,
          ...values,
        };
        setPosts([newPost, ...posts]);
      }
      setOpenModal(false);
      form.resetFields();
      setEditing(null);
    });
  };

  // ================= TAG CRUD =================
  const [tagInput, setTagInput] = useState("");

  const tagUsage = (tag: string) =>
    posts.filter((p) => p.tags.includes(tag)).length;

  // ================= UI =================
  const renderHome = () => (
    <>
      <Input.Search
        placeholder="Tìm kiếm..."
        onChange={(e) => debouncedSearch(e.target.value)}
        style={{ marginBottom: 20 }}
      />

      <div style={{ marginBottom: 16 }}>
        {tags.map((tag) => (
          <Tag
            key={tag}
            color={filterTag === tag ? "blue" : "default"}
            onClick={() => setFilterTag(tag)}
          >
            {tag}
          </Tag>
        ))}
        <Button onClick={() => setFilterTag(null)}>Reset</Button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}>
        {paginatedPosts.map((p) => (
          <Card
            key={p.id}
            cover={<img src={p.thumbnail} />}
            onClick={() => {
              setSelectedPost({ ...p, views: p.views + 1 });
              setPosts((prev) =>
                prev.map((x) =>
                  x.id === p.id ? { ...x, views: x.views + 1 } : x
                )
              );
              setPage("detail");
            }}
          >
            <Title level={5}>{p.title}</Title>
            <Paragraph>{p.content.slice(0, 80)}...</Paragraph>

            <Text type="secondary">
              {p.author} • {dayjs(p.createdAt).format("DD/MM/YYYY")}
            </Text>

            <div style={{ marginTop: 8 }}>
              {p.tags.map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <Pagination
        current={currentPage}
        total={filteredPosts.length}
        pageSize={pageSize}
        onChange={setCurrentPage}
        style={{ marginTop: 20 }}
      />
    </>
  );

  const renderDetail = () => {
    if (!selectedPost) return null;

    const related = posts
      .filter(
        (p) =>
          p.id !== selectedPost.id &&
          p.tags.some((t) => selectedPost.tags.includes(t))
      )
      .slice(0, 3);

    return (
      <>
        <Button onClick={() => setPage("home")}>← Back</Button>
        <Title>{selectedPost.title}</Title>

        <Text type="secondary">
          {selectedPost.author} •{" "}
          {dayjs(selectedPost.createdAt).format("DD/MM/YYYY")}
        </Text>

        <div
          dangerouslySetInnerHTML={{
            __html: marked(selectedPost.content),
          }}
          style={{ marginTop: 20 }}
        />

        <p>Views: {selectedPost.views}</p>

        <Title level={4}>Related</Title>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
          {related.map((p) => (
            <Card key={p.id} onClick={() => setSelectedPost(p)}>
              {p.title}
            </Card>
          ))}
        </div>
      </>
    );
  };

  const renderAdmin = () => (
    <>
      <Input
        placeholder="Search title..."
        onChange={(e) => setAdminSearch(e.target.value)}
        style={{ width: 200, marginRight: 10 }}
      />

      <Select
        defaultValue="all"
        style={{ width: 150 }}
        onChange={(v) => setAdminStatus(v)}
      >
        <Option value="all">All</Option>
        <Option value="draft">Draft</Option>
        <Option value="published">Published</Option>
      </Select>

      <Button
        type="primary"
        style={{ marginLeft: 10 }}
        onClick={() => {
          setOpenModal(true);
          setEditing(null);
        }}
      >
        Add Post
      </Button>

      <Table
        rowKey="id"
        dataSource={adminFiltered}
        style={{ marginTop: 20 }}
        columns={[
          { title: "Title", dataIndex: "title" },
          { title: "Status", dataIndex: "status" },
          {
            title: "Tags",
            render: (_, r) => r.tags.map((t: string) => <Tag key={t}>{t}</Tag>),
          },
          { title: "Views", dataIndex: "views" },
          {
            title: "Date",
            render: (_, r) => dayjs(r.createdAt).format("DD/MM/YYYY"),
          },
          {
            title: "Action",
            render: (_, r) => (
              <>
                <Button
                  onClick={() => {
                    setEditing(r);
                    setOpenModal(true);
                    form.setFieldsValue(r);
                  }}
                >
                  Edit
                </Button>
                <Popconfirm
                  title="Delete?"
                  onConfirm={() =>
                    setPosts(posts.filter((p) => p.id !== r.id))
                  }
                >
                  <Button danger>Delete</Button>
                </Popconfirm>
              </>
            ),
          },
        ]}
      />

      <Modal
        open={openModal}
        onCancel={() => setOpenModal(false)}
        onOk={handleSave}
        title="Post"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="Title" required>
            <Input />
          </Form.Item>
          <Form.Item name="slug" label="Slug">
            <Input />
          </Form.Item>
          <Form.Item name="thumbnail" label="Thumbnail">
            <Input />
          </Form.Item>
          <Form.Item name="tags" label="Tags">
            <Select
              mode="tags"
              onChange={(v) => setTags([...new Set([...tags, ...v])])}
            />
          </Form.Item>
          <Form.Item name="status" label="Status">
            <Select>
              <Option value="draft">Draft</Option>
              <Option value="published">Published</Option>
            </Select>
          </Form.Item>
          <Form.Item name="content" label="Content">
            <Input.TextArea rows={6} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );

  const renderTagManager = () => (
    <>
      <Title level={4}>Tag Manager</Title>

      <Input
        placeholder="New tag..."
        value={tagInput}
        onChange={(e) => setTagInput(e.target.value)}
        style={{ width: 200 }}
      />
      <Button
        onClick={() => {
          if (tagInput && !tags.includes(tagInput)) {
            setTags([...tags, tagInput]);
            setTagInput("");
          }
        }}
      >
        Add
      </Button>

      <Table
        rowKey={(r) => r}
        dataSource={tags}
        style={{ marginTop: 20 }}
        columns={[
          { title: "Tag", render: (t) => t },
          { title: "Usage", render: (t) => tagUsage(t) },
          {
            title: "Action",
            render: (t) => (
              <Popconfirm
                title="Delete?"
                onConfirm={() => setTags(tags.filter((x) => x !== t))}
              >
                <Button danger>Delete</Button>
              </Popconfirm>
            ),
          },
        ]}
      />
    </>
  );

  const renderAbout = () => (
    <div style={{ textAlign: "center" }}>
      <Avatar size={100} src="https://i.pravatar.cc/150" />
      <Title>Bùi Hoàng Hiệp</Title>
      <p>Frontend Developer - React & TypeScript</p>
    </div>
  );

  return (
    <Layout>
      <Header>
        <Menu
          theme="dark"
          mode="horizontal"
          onClick={(e) => setPage(e.key)}
          items={[
            { key: "home", label: "Home" },
            { key: "admin", label: "Admin" },
            { key: "tags", label: "Tags" },
            { key: "about", label: "About" },
          ]}
        />
      </Header>

      <Content style={{ padding: 20 }}>
        {page === "home" && renderHome()}
        {page === "detail" && renderDetail()}
        {page === "admin" && renderAdmin()}
        {page === "tags" && renderTagManager()}
        {page === "about" && renderAbout()}
      </Content>
    </Layout>
  );
}
```
