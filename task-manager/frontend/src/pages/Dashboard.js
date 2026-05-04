import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { dashboardAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/Layout';
import { formatDistanceToNow, isPast } from 'date-fns';

const COLORS = ['#5a5a7a', '#f59e0b', '#22c55e'];

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardAPI.getOverview()
      .then(r => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <div className="spinner" />
    </div>
  );

  const stats = data?.stats || {};
  const statusData = [
    { name: 'To Do', value: stats.tasksByStatus?.todo || 0 },
    { name: 'In Progress', value: stats.tasksByStatus?.in_progress || 0 },
    { name: 'Done', value: stats.tasksByStatus?.done || 0 }
  ];
  const userTaskData = (data?.tasksByUser || []).map(u => ({
    name: u.user.name.split(' ')[0],
    todo: u.todo,
    in_progress: u.in_progress,
    done: u.done
  }));

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{greeting()}, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="page-subtitle">Here's what's happening across your projects</p>
        </div>
        <Link to="/projects" className="btn btn-primary">+ New Project</Link>
      </div>

      <div className="page-body">
        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card blue">
            <div className="stat-icon">📁</div>
            <div className="stat-value">{stats.totalProjects || 0}</div>
            <div className="stat-label">Total Projects</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">📋</div>
            <div className="stat-value">{stats.totalTasks || 0}</div>
            <div className="stat-label">Total Tasks</div>
          </div>
          <div className="stat-card yellow">
            <div className="stat-icon">⏳</div>
            <div className="stat-value">{stats.tasksByStatus?.in_progress || 0}</div>
            <div className="stat-label">In Progress</div>
          </div>
          <div className="stat-card green">
            <div className="stat-icon">✅</div>
            <div className="stat-value">{stats.completionRate || 0}%</div>
            <div className="stat-label">Completion Rate</div>
          </div>
          <div className="stat-card red">
            <div className="stat-icon">⚠️</div>
            <div className="stat-value">{stats.overdueTasks || 0}</div>
            <div className="stat-label">Overdue Tasks</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">👤</div>
            <div className="stat-value">{stats.myTasks || 0}</div>
            <div className="stat-label">My Tasks</div>
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 24 }}>
          {/* Status chart */}
          <div className="card">
            <div className="card-title">Tasks by Status</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
              <div style={{ width: 140, height: 140, flexShrink: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} cx="50%" cy="50%" innerRadius={40} outerRadius={60} dataKey="value">
                      {statusData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                    </Pie>
                    <Tooltip formatter={(v, n) => [v, n]} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {statusData.map((s, i) => (
                  <div key={s.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[i] }} />
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{s.name}</span>
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tasks per user */}
          <div className="card">
            <div className="card-title">Tasks per Member</div>
            {userTaskData.length > 0 ? (
              <div style={{ height: 140 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={userTaskData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                    <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="todo" stackId="a" fill="#5a5a7a" radius={[0,0,0,0]} name="To Do" />
                    <Bar dataKey="in_progress" stackId="a" fill="#f59e0b" name="In Progress" />
                    <Bar dataKey="done" stackId="a" fill="#22c55e" radius={[4,4,0,0]} name="Done" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '24px' }}>
                <div className="empty-state-desc">No assigned tasks yet</div>
              </div>
            )}
          </div>
        </div>

        <div className="grid-2">
          {/* Overdue tasks */}
          <div className="card">
            <div className="card-title" style={{ marginBottom: 16 }}>⚠ Overdue Tasks</div>
            {data?.overdueTasks?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {data.overdueTasks.map(task => (
                  <div key={task._id} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '10px', background: 'var(--red-dim)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(239,68,68,0.2)' }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{task.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--red)', marginTop: 2 }}>
                        Due {formatDistanceToNow(new Date(task.dueDate), { addSuffix: true })}
                      </div>
                    </div>
                    <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: 24 }}>
                <div style={{ fontSize: 28 }}>🎉</div>
                <div className="empty-state-desc" style={{ marginTop: 8 }}>No overdue tasks!</div>
              </div>
            )}
          </div>

          {/* Recent tasks */}
          <div className="card">
            <div className="card-title" style={{ marginBottom: 16 }}>Recent Tasks</div>
            {data?.recentTasks?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {data.recentTasks.map(task => (
                  <div key={task._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)' }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{task.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        {task.project?.name} · {formatDistanceToNow(new Date(task.createdAt), { addSuffix: true })}
                      </div>
                    </div>
                    <span className={`badge badge-${task.status}`}>
                      {task.status === 'in_progress' ? 'In Progress' : task.status === 'todo' ? 'To Do' : 'Done'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: 24 }}>
                <div className="empty-state-desc">No tasks yet</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
