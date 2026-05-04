import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { projectsAPI, tasksAPI, dashboardAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { format, isPast, formatDistanceToNow } from 'date-fns';

// ─── Task Modal ────────────────────────────────────────────────────
function TaskModal({ task, project, isAdmin, onClose, onSave, onDelete }) {
  const isNew = !task;
  const [form, setForm] = useState(task ? {
    title: task.title, description: task.description || '',
    priority: task.priority, status: task.status,
    dueDate: task.dueDate ? format(new Date(task.dueDate), 'yyyy-MM-dd') : '',
    assignedTo: task.assignedTo?._id || ''
  } : { title: '', description: '', priority: 'medium', status: 'todo', dueDate: '', assignedTo: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = { ...form, project: project._id };
      if (!payload.dueDate) delete payload.dueDate;
      if (!payload.assignedTo) delete payload.assignedTo;
      let res;
      if (isNew) {
        res = await tasksAPI.create(payload);
      } else {
        res = await tasksAPI.update(task._id, payload);
      }
      onSave(res.data.task, isNew);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save task');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this task?')) return;
    setLoading(true);
    try {
      await tasksAPI.delete(task._id);
      onDelete(task._id);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{isNew ? 'Create Task' : (isAdmin ? 'Edit Task' : 'Update Status')}</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          {isAdmin ? (
            <>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="form-input" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Task title" required autoFocus />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="What needs to be done?" rows={3} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-input" value={form.priority} onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}>
                    <option value="low">🟢 Low</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="high">🔴 High</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))}>
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={form.dueDate} onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assign To</label>
                  <select className="form-input" value={form.assignedTo} onChange={e => setForm(p => ({ ...p, assignedTo: e.target.value }))}>
                    <option value="">Unassigned</option>
                    {project.members?.map(m => (
                      <option key={m.user._id} value={m.user._id}>{m.user.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          ) : (
            <div className="form-group">
              <div style={{ padding: '12px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', marginBottom: 16 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{task.title}</div>
                {task.description && <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{task.description}</div>}
              </div>
              <label className="form-label">Update Status</label>
              <select className="form-input" value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))}>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
          )}
          <div className="modal-footer">
            {!isNew && isAdmin && (
              <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={loading}>Delete</button>
            )}
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : isNew ? 'Create Task' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Add Member Modal ──────────────────────────────────────────────
function AddMemberModal({ project, onClose, onAdd }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await projectsAPI.addMember(project._id, { email, role });
      onAdd(res.data.project);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add member');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Add Member</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="member@example.com" required autoFocus />
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>User must have an account on TaskFlow</div>
          </div>
          <div className="form-group">
            <label className="form-label">Role</label>
            <select className="form-input" value={role} onChange={e => setRole(e.target.value)}>
              <option value="member">Member — view & update assigned tasks</option>
              <option value="admin">Admin — full project management</option>
            </select>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Adding...' : 'Add Member'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Task Card ─────────────────────────────────────────────────────
function TaskCard({ task, onClick }) {
  const isOverdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status !== 'done';
  return (
    <div className="task-card" onClick={() => onClick(task)}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
        <div className="task-card-title" style={{ flex: 1 }}>{task.title}</div>
        <span className={`badge badge-${task.priority}`}>{task.priority}</span>
      </div>
      {task.description && (
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
          {task.description}
        </div>
      )}
      <div className="task-card-meta">
        {task.dueDate && (
          <span className={`task-due ${isOverdue ? 'overdue' : ''}`}>
            {isOverdue ? '⚠' : '📅'} {format(new Date(task.dueDate), 'MMM d')}
          </span>
        )}
        {task.assignedTo ? (
          <div className="task-assignee">
            <div className="user-avatar" style={{ width: 20, height: 20, fontSize: 8, background: 'var(--accent)' }}>
              {task.assignedTo.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
            </div>
            <span>{task.assignedTo.name?.split(' ')[0]}</span>
          </div>
        ) : (
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Unassigned</span>
        )}
      </div>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────
export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('board');
  const [taskModal, setTaskModal] = useState(null); // null | 'new' | task object
  const [showAddMember, setShowAddMember] = useState(false);
  const [dashData, setDashData] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const [pRes, tRes] = await Promise.all([
        projectsAPI.getOne(id),
        tasksAPI.getAll({ project: id })
      ]);
      setProject(pRes.data.project);
      setTasks(tRes.data.tasks);
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 403) navigate('/projects');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (activeTab === 'analytics') {
      dashboardAPI.getProject(id).then(r => setDashData(r.data)).catch(console.error);
    }
  }, [activeTab, id]);

  const isAdmin = project?.userRole === 'admin';

  const handleSaveTask = (task, isNew) => {
    if (isNew) setTasks(p => [task, ...p]);
    else setTasks(p => p.map(t => t._id === task._id ? task : t));
  };

  const handleDeleteTask = (taskId) => {
    setTasks(p => p.filter(t => t._id !== taskId));
  };

  const handleDeleteProject = async () => {
    if (!window.confirm(`Delete project "${project.name}" and all its tasks? This cannot be undone.`)) return;
    try {
      await projectsAPI.delete(id);
      navigate('/projects');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete project');
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm('Remove this member from the project?')) return;
    try {
      const res = await projectsAPI.removeMember(id, memberId);
      setProject(res.data.project);
      setProject(p => ({ ...p, ...res.data.project }));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove member');
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <div className="spinner" />
    </div>
  );

  if (!project) return null;

  const todoTasks = tasks.filter(t => t.status === 'todo');
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress');
  const doneTasks = tasks.filter(t => t.status === 'done');
  const overdueTasks = tasks.filter(t => t.dueDate && isPast(new Date(t.dueDate)) && t.status !== 'done');

  return (
    <>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/projects" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: 14 }}>Projects</Link>
          <span style={{ color: 'var(--text-muted)' }}>/</span>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: project.color }} />
              <h1 className="page-title" style={{ fontSize: 20 }}>{project.name}</h1>
              <span className={`badge badge-${project.userRole}`}>{project.userRole}</span>
            </div>
            {project.description && <p className="page-subtitle">{project.description}</p>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {isAdmin && (
            <>
              <button className="btn btn-secondary" onClick={() => setShowAddMember(true)}>+ Add Member</button>
              <button className="btn btn-primary" onClick={() => setTaskModal('new')}>+ New Task</button>
            </>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div style={{ padding: '0 32px', display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 4 }}>
        {[
          { label: 'Total', value: tasks.length, color: 'var(--text-primary)' },
          { label: 'To Do', value: todoTasks.length, color: 'var(--text-secondary)' },
          { label: 'In Progress', value: inProgressTasks.length, color: 'var(--yellow)' },
          { label: 'Done', value: doneTasks.length, color: 'var(--green)' },
          { label: 'Overdue', value: overdueTasks.length, color: 'var(--red)' },
        ].map(s => (
          <div key={s.label} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ color: s.color, fontWeight: 700, fontFamily: 'var(--font-mono)', fontSize: 16 }}>{s.value}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{s.label}</span>
          </div>
        ))}
      </div>

      <div className="page-body" style={{ paddingTop: 16 }}>
        <div className="tabs">
          {['board', 'members', 'analytics'].map(tab => (
            <button key={tab} className={`tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
              {tab === 'board' ? '📋 Board' : tab === 'members' ? '👥 Members' : '📊 Analytics'}
            </button>
          ))}
          {isAdmin && (
            <button className="tab" style={{ marginLeft: 'auto', color: 'var(--red)' }} onClick={handleDeleteProject}>
              🗑 Delete Project
            </button>
          )}
        </div>

        {/* BOARD TAB */}
        {activeTab === 'board' && (
          <div className="task-board">
            {[
              { key: 'todo', label: 'To Do', tasks: todoTasks, color: 'var(--text-muted)' },
              { key: 'in_progress', label: 'In Progress', tasks: inProgressTasks, color: 'var(--yellow)' },
              { key: 'done', label: 'Done', tasks: doneTasks, color: 'var(--green)' }
            ].map(col => (
              <div key={col.key} className="task-column">
                <div className="task-column-header">
                  <div className="task-column-title" style={{ color: col.color }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: col.color }} />
                    {col.label}
                    <span className="task-count-badge">{col.tasks.length}</span>
                  </div>
                </div>
                {col.tasks.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: 13 }}>No tasks</div>
                ) : (
                  col.tasks.map(task => (
                    <TaskCard key={task._id} task={task} onClick={setTaskModal} />
                  ))
                )}
                {isAdmin && col.key === 'todo' && (
                  <button className="btn btn-ghost" style={{ width: '100%', marginTop: 8, justifyContent: 'flex-start', color: 'var(--text-muted)', fontSize: 13 }}
                    onClick={() => setTaskModal('new')}>
                    + Add task
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* MEMBERS TAB */}
        {activeTab === 'members' && (
          <div>
            <div className="card">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Role</th>
                      <th>Tasks Assigned</th>
                      <th>Joined</th>
                      {isAdmin && <th>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {project.members?.map(member => {
                      const memberTasks = tasks.filter(t => t.assignedTo?._id === member.user._id || t.assignedTo?._id?.toString() === member.user._id?.toString());
                      const isMe = member.user._id === user?._id || member.user._id?.toString() === user?._id?.toString();
                      return (
                        <tr key={member.user._id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div className="user-avatar" style={{ width: 32, height: 32, fontSize: 12, background: project.color + '88', flexShrink: 0 }}>
                                {member.user.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                              </div>
                              <div>
                                <div style={{ fontWeight: 500, fontSize: 14, color: 'var(--text-primary)' }}>{member.user.name} {isMe && <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>(you)</span>}</div>
                                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{member.user.email}</div>
                              </div>
                            </div>
                          </td>
                          <td><span className={`badge badge-${member.role}`}>{member.role}</span></td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-primary)' }}>{memberTasks.length}</td>
                          <td>{member.joinedAt ? format(new Date(member.joinedAt), 'MMM d, yyyy') : '—'}</td>
                          {isAdmin && (
                            <td>
                              {!isMe && (
                                <button className="btn btn-danger btn-sm" onClick={() => handleRemoveMember(member.user._id)}>
                                  Remove
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ANALYTICS TAB */}
        {activeTab === 'analytics' && dashData && (
          <div>
            <div className="stats-grid" style={{ marginBottom: 24 }}>
              <div className="stat-card">
                <div className="stat-icon">📋</div>
                <div className="stat-value">{dashData.stats.totalTasks}</div>
                <div className="stat-label">Total Tasks</div>
              </div>
              <div className="stat-card green">
                <div className="stat-icon">✅</div>
                <div className="stat-value">{dashData.stats.completionRate}%</div>
                <div className="stat-label">Completion Rate</div>
              </div>
              <div className="stat-card red">
                <div className="stat-icon">⚠️</div>
                <div className="stat-value">{dashData.stats.overdueTasks}</div>
                <div className="stat-label">Overdue</div>
              </div>
              <div className="stat-card yellow">
                <div className="stat-icon">⏳</div>
                <div className="stat-value">{dashData.stats.tasksByStatus.in_progress}</div>
                <div className="stat-label">In Progress</div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-title" style={{ marginBottom: 16 }}>Tasks per Member</div>
                {dashData.tasksByMember.map(m => (
                  <div key={m.user._id} style={{ marginBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                        <div className="user-avatar" style={{ width: 24, height: 24, fontSize: 9, background: project.color + '88' }}>
                          {m.user.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        {m.user.name}
                        <span className={`badge badge-${m.role}`}>{m.role}</span>
                      </div>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-muted)' }}>{m.total} tasks</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: m.total > 0 ? `${Math.round((m.done / m.total) * 100)}%` : '0%', background: project.color }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="card">
                <div className="card-title" style={{ marginBottom: 16 }}>Priority Breakdown</div>
                {[
                  { label: 'High', key: 'high', color: 'var(--red)' },
                  { label: 'Medium', key: 'medium', color: 'var(--yellow)' },
                  { label: 'Low', key: 'low', color: 'var(--green)' }
                ].map(p => {
                  const count = dashData.stats.tasksByPriority[p.key];
                  const total = dashData.stats.totalTasks;
                  return (
                    <div key={p.key} style={{ marginBottom: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                        <span style={{ color: p.color, fontWeight: 600 }}>{p.label}</span>
                        <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{count}</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: total > 0 ? `${Math.round((count / total) * 100)}%` : '0%', background: p.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Task Modal */}
      {taskModal && (
        <TaskModal
          task={taskModal === 'new' ? null : taskModal}
          project={project}
          isAdmin={isAdmin}
          onClose={() => setTaskModal(null)}
          onSave={handleSaveTask}
          onDelete={handleDeleteTask}
        />
      )}

      {/* Add Member Modal */}
      {showAddMember && (
        <AddMemberModal
          project={project}
          onClose={() => setShowAddMember(false)}
          onAdd={(updatedProject) => setProject(p => ({ ...p, ...updatedProject }))}
        />
      )}
    </>
  );
}
