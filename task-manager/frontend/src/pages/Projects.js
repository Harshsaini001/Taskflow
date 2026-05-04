import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { projectsAPI } from '../utils/api';

const PROJECT_COLORS = ['#7c6af7', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#ec4899', '#14b8a6'];

function CreateProjectModal({ onClose, onCreate }) {
  const [form, setForm] = useState({ name: '', description: '', color: PROJECT_COLORS[0] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await projectsAPI.create(form);
      onCreate(res.data.project);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Create Project</div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>✕</button>
        </div>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Project Name *</label>
            <input className="form-input" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Website Redesign" required autoFocus />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-input" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Brief description..." rows={3} />
          </div>
          <div className="form-group">
            <label className="form-label">Color</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {PROJECT_COLORS.map(c => (
                <button key={c} type="button" onClick={() => setForm(p => ({ ...p, color: c }))}
                  style={{ width: 28, height: 28, borderRadius: '50%', background: c, border: form.color === c ? '3px solid white' : '3px solid transparent', cursor: 'pointer', boxShadow: form.color === c ? `0 0 0 2px ${c}` : 'none', outline: 'none', transition: 'all 0.15s' }} />
              ))}
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Creating...' : 'Create Project'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    projectsAPI.getAll()
      .then(r => setProjects(r.data.projects))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = projects.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">{projects.length} project{projects.length !== 1 ? 's' : ''} · You are admin in {projects.filter(p => p.userRole === 'admin').length}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Project</button>
      </div>

      <div className="page-body">
        {projects.length > 3 && (
          <div style={{ marginBottom: 20 }}>
            <input className="form-input" placeholder="Search projects..." value={search} onChange={e => setSearch(e.target.value)} style={{ maxWidth: 300 }} />
          </div>
        )}

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
            <div className="spinner" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <div className="empty-state-title">{search ? 'No projects match your search' : 'No projects yet'}</div>
            <div className="empty-state-desc">{!search && 'Create your first project to start managing tasks'}</div>
            {!search && <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowCreate(true)}>+ Create Project</button>}
          </div>
        ) : (
          <div className="grid-auto">
            {filtered.map(project => (
              <Link key={project._id} to={`/projects/${project._id}`} className="project-card">
                <div className="project-card-header">
                  <div className="project-card-name">
                    <span className="color-dot" style={{ background: project.color, marginRight: 8 }} />
                    {project.name}
                  </div>
                  <span className={`badge badge-${project.userRole}`}>{project.userRole}</span>
                </div>
                {project.description && (
                  <div className="project-card-desc">{project.description}</div>
                )}
                <div className="project-progress">
                  <div className="progress-label">
                    {project.completedCount} / {project.taskCount} tasks complete
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{
                      width: project.taskCount > 0 ? `${Math.round((project.completedCount / project.taskCount) * 100)}%` : '0%',
                      background: project.color
                    }} />
                  </div>
                </div>
                <div className="project-card-footer">
                  <div className="members-stack">
                    {project.members?.slice(0, 4).map(m => (
                      <div key={m.user._id} className="user-avatar" title={m.user.name}
                        style={{ width: 24, height: 24, fontSize: 9, marginLeft: '-6px', background: project.color + 'aa', border: '2px solid var(--bg-card)' }}>
                        {m.user.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </div>
                    ))}
                    {project.members?.length > 4 && (
                      <div className="user-avatar" style={{ width: 24, height: 24, fontSize: 9, marginLeft: '-6px', background: 'var(--bg-elevated)', border: '2px solid var(--bg-card)' }}>
                        +{project.members.length - 4}
                      </div>
                    )}
                  </div>
                  <span className="text-sm text-muted">{project.members?.length} member{project.members?.length !== 1 ? 's' : ''}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {showCreate && <CreateProjectModal onClose={() => setShowCreate(false)} onCreate={p => setProjects(prev => [p, ...prev])} />}
    </>
  );
}
