import React, { useEffect, useMemo, useState } from 'react';
import { Layout, Menu, Card, Row, Col, Statistic, Table, Input, Select, Button, Modal, Form, DatePicker, Tag, Space } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import dayjs from 'dayjs';

const { Header, Content, Sider } = Layout;

const STORAGE_KEY = 'kanban_tasks';

const statusMap = {
  todo: 'Cần làm',
  inprogress: 'Đang làm',
  done: 'Hoàn thành',
};

const priorityColors = {
  high: 'red',
  medium: 'orange',
  low: 'green',
};

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [page, setPage] = useState('dashboard');
  const [open, setOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [form] = Form.useForm();

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) setTasks(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  const stats = useMemo(() => ({
    total: tasks.length,
    completed: tasks.filter(t => t.status === 'done').length,
    overdue: tasks.filter(t => t.status !== 'done' && dayjs(t.deadline).isBefore(dayjs(), 'day')).length,
  }), [tasks]);

  const onFinish = (values) => {
    const payload = {
      ...values,
      deadline: values.deadline.format('YYYY-MM-DD'),
      id: editingTask?.id || Date.now().toString(),
      status: editingTask?.status || 'todo',
    };

    if (editingTask) {
      setTasks(prev => prev.map(t => t.id === editingTask.id ? payload : t));
    } else {
      setTasks(prev => [...prev, payload]);
    }

    setOpen(false);
    setEditingTask(null);
    form.resetFields();
  };

  const openEdit = (task) => {
    setEditingTask(task);
    form.setFieldsValue({ ...task, deadline: dayjs(task.deadline) });
    setOpen(true);
  };

  const deleteTask = (id) => setTasks(prev => prev.filter(t => t.id !== id));

  const onDragEnd = (result) => {
    if (!result.destination) return;
    const { draggableId, destination } = result;
    setTasks(prev => prev.map(task =>
      task.id === draggableId ? { ...task, status: destination.droppableId } : task
    ));
  };

  const filteredTasks = tasks
    .filter(t => filterStatus === 'all' ? true : t.status === filterStatus)
    .filter(t => t.title.toLowerCase().includes(search.toLowerCase()));

  const columns = [
    { title: 'Tên Task', dataIndex: 'title' },
    { title: 'Deadline', dataIndex: 'deadline', sorter: (a, b) => dayjs(a.deadline).unix() - dayjs(b.deadline).unix() },
    { title: 'Ưu tiên', dataIndex: 'priority', render: p => <Tag color={priorityColors[p]}>{p}</Tag> },
    { title: 'Trạng thái', dataIndex: 'status', render: s => statusMap[s] },
    { title: 'Tag', dataIndex: 'tag' },
    {
      title: 'Action',
      render: (_, record) => (
        <Space>
          <Button onClick={() => openEdit(record)}>Sửa</Button>
          <Button danger onClick={() => deleteTask(record.id)}>Xóa</Button>
        </Space>
      )
    }
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider>
        <Menu theme="dark" mode="inline" selectedKeys={[page]} onClick={({ key }) => setPage(key)} items={[
          { key: 'dashboard', label: 'Dashboard' },
          { key: 'kanban', label: 'Kanban Board' },
          { key: 'tasks', label: 'Danh sách Task' },
        ]} />
      </Sider>
      <Layout>
        <Header style={{ color: '#fff', fontSize: 20 }}>Task Tracker Kanban</Header>
        <Content style={{ padding: 24 }}>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingTask(null); form.resetFields(); setOpen(true); }}>
            Thêm Task
          </Button>

          {page === 'dashboard' && (
            <Row gutter={16} style={{ marginTop: 24 }}>
              <Col span={8}><Card><Statistic title="Tổng Task" value={stats.total} /></Card></Col>
              <Col span={8}><Card><Statistic title="Hoàn Thành" value={stats.completed} /></Card></Col>
              <Col span={8}><Card><Statistic title="Quá Hạn" value={stats.overdue} /></Card></Col>
            </Row>
          )}

          {page === 'kanban' && (
            <DragDropContext onDragEnd={onDragEnd}>
              <Row gutter={16} style={{ marginTop: 24 }}>
                {Object.entries(statusMap).map(([key, label]) => (
                  <Col span={8} key={key}>
                    <Card title={label}>
                      <Droppable droppableId={key}>
                        {(provided) => (
                          <div ref={provided.innerRef} {...provided.droppableProps} style={{ minHeight: 300 }}>
                            {tasks.filter(t => t.status === key).map((task, index) => (
                              <Draggable draggableId={task.id} index={index} key={task.id}>
                                {(provided) => (
                                  <Card ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} style={{ marginBottom: 8 }}>
                                    <b>{task.title}</b><br />
                                    {task.deadline}<br />
                                    <Tag color={priorityColors[task.priority]}>{task.priority}</Tag>
                                  </Card>
                                )}
                              </Draggable>
                            ))}
                            {provided.placeholder}
                          </div>
                        )}
                      </Droppable>
                    </Card>
                  </Col>
                ))}
              </Row>
            </DragDropContext>
          )}

          {page === 'tasks' && (
            <div style={{ marginTop: 24 }}>
              <Space style={{ marginBottom: 16 }}>
                <Input placeholder="Tìm theo tên" onChange={e => setSearch(e.target.value)} />
                <Select defaultValue="all" onChange={setFilterStatus} options={[
                  { value: 'all', label: 'Tất cả' },
                  { value: 'todo', label: 'Cần làm' },
                  { value: 'inprogress', label: 'Đang làm' },
                  { value: 'done', label: 'Hoàn thành' },
                ]} />
              </Space>
              <Table rowKey="id" columns={columns} dataSource={filteredTasks} />
            </div>
          )}
        </Content>
      </Layout>

      <Modal open={open} title={editingTask ? 'Chỉnh sửa Task' : 'Thêm Task'} onCancel={() => setOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item name="title" label="Tên Task" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="description" label="Mô tả"><Input.TextArea /></Form.Item>
          <Form.Item name="deadline" label="Deadline" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="priority" label="Ưu tiên" rules={[{ required: true }]}>
            <Select options={[
              { value: 'high', label: 'Cao' },
              { value: 'medium', label: 'Trung bình' },
              { value: 'low', label: 'Thấp' },
            ]} />
          </Form.Item>
          <Form.Item name="tag" label="Tag"><Input /></Form.Item>
        </Form>
      </Modal>
    </Layout>
  );
}
