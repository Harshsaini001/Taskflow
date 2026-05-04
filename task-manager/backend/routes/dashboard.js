const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const Project = require('../models/Project');
const { protect } = require('../middleware/auth');

router.use(protect);

// @GET /api/dashboard - Overall user dashboard
router.get('/', async (req, res) => {
  try {
    // Get user's projects
    const projects = await Project.find({ 'members.user': req.user._id });
    const projectIds = projects.map(p => p._id);

    // All tasks in user's projects
    const allTasks = await Task.find({ project: { $in: projectIds } })
      .populate('assignedTo', 'name email avatar')
      .populate('project', 'name color');

    const now = new Date();

    // Stats
    const stats = {
      totalProjects: projects.length,
      totalTasks: allTasks.length,
      tasksByStatus: {
        todo: allTasks.filter(t => t.status === 'todo').length,
        in_progress: allTasks.filter(t => t.status === 'in_progress').length,
        done: allTasks.filter(t => t.status === 'done').length
      },
      overdueTasks: allTasks.filter(t => t.dueDate && t.dueDate < now && t.status !== 'done').length,
      myTasks: allTasks.filter(t => t.assignedTo?._id?.toString() === req.user._id.toString()).length,
      completionRate: allTasks.length
        ? Math.round((allTasks.filter(t => t.status === 'done').length / allTasks.length) * 100)
        : 0
    };

    // Tasks per user (across all projects)
    const tasksByUser = {};
    allTasks.forEach(task => {
      if (task.assignedTo) {
        const uid = task.assignedTo._id.toString();
        if (!tasksByUser[uid]) {
          tasksByUser[uid] = {
            user: task.assignedTo,
            total: 0,
            done: 0,
            in_progress: 0,
            todo: 0
          };
        }
        tasksByUser[uid].total++;
        tasksByUser[uid][task.status]++;
      }
    });

    // Recent overdue tasks
    const overdueTasks = allTasks
      .filter(t => t.dueDate && t.dueDate < now && t.status !== 'done')
      .sort((a, b) => a.dueDate - b.dueDate)
      .slice(0, 10);

    // Recent tasks
    const recentTasks = [...allTasks]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 5);

    res.json({
      stats,
      tasksByUser: Object.values(tasksByUser),
      overdueTasks,
      recentTasks,
      projects: projects.slice(0, 5)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching dashboard data' });
  }
});

// @GET /api/dashboard/project/:id - Project-specific dashboard
router.get('/project/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id).populate('members.user', 'name email avatar');
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!project.isMember(req.user._id)) return res.status(403).json({ message: 'Access denied' });

    const tasks = await Task.find({ project: req.params.id })
      .populate('assignedTo', 'name email avatar');

    const now = new Date();

    const stats = {
      totalTasks: tasks.length,
      tasksByStatus: {
        todo: tasks.filter(t => t.status === 'todo').length,
        in_progress: tasks.filter(t => t.status === 'in_progress').length,
        done: tasks.filter(t => t.status === 'done').length
      },
      tasksByPriority: {
        high: tasks.filter(t => t.priority === 'high').length,
        medium: tasks.filter(t => t.priority === 'medium').length,
        low: tasks.filter(t => t.priority === 'low').length
      },
      overdueTasks: tasks.filter(t => t.dueDate && t.dueDate < now && t.status !== 'done').length,
      completionRate: tasks.length
        ? Math.round((tasks.filter(t => t.status === 'done').length / tasks.length) * 100)
        : 0
    };

    const tasksByMember = project.members.map(m => {
      const memberTasks = tasks.filter(t => t.assignedTo?._id?.toString() === m.user._id.toString());
      return {
        user: m.user,
        role: m.role,
        total: memberTasks.length,
        done: memberTasks.filter(t => t.status === 'done').length,
        in_progress: memberTasks.filter(t => t.status === 'in_progress').length,
        todo: memberTasks.filter(t => t.status === 'todo').length
      };
    });

    res.json({ stats, tasksByMember, project });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching project dashboard' });
  }
});

module.exports = router;
