const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { protect } = require('../middleware/auth');

router.use(protect);

// @GET /api/tasks?project=id - Get tasks for a project
router.get('/', async (req, res) => {
  try {
    const { project: projectId, status, priority, assignedTo, overdue } = req.query;

    if (!projectId) return res.status(400).json({ message: 'Project ID required' });

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!project.isMember(req.user._id)) return res.status(403).json({ message: 'Access denied' });

    const filter = { project: projectId };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignedTo) filter.assignedTo = assignedTo;
    if (overdue === 'true') {
      filter.dueDate = { $lt: new Date() };
      filter.status = { $ne: 'done' };
    }

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email')
      .sort({ priority: -1, dueDate: 1, createdAt: -1 });

    res.json({ tasks });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching tasks' });
  }
});

// @POST /api/tasks - Create task
router.post('/', [
  body('title').trim().isLength({ min: 2, max: 200 }).withMessage('Title required (2-200 chars)'),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('project').isMongoId().withMessage('Valid project ID required'),
  body('priority').optional().isIn(['low', 'medium', 'high']),
  body('status').optional().isIn(['todo', 'in_progress', 'done']),
  body('dueDate').optional().isISO8601().withMessage('Invalid date format'),
  body('assignedTo').optional().isMongoId()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

  try {
    const { title, description, project: projectId, priority, status, dueDate, assignedTo } = req.body;

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!project.isMember(req.user._id)) return res.status(403).json({ message: 'Access denied' });

    // Only admins can create tasks
    if (!project.isAdmin(req.user._id)) {
      return res.status(403).json({ message: 'Only admins can create tasks' });
    }

    // Validate assignee is a project member
    if (assignedTo && !project.isMember(assignedTo)) {
      return res.status(400).json({ message: 'Assignee must be a project member' });
    }

    const task = await Task.create({
      title, description, project: projectId, priority, status,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      assignedTo,
      createdBy: req.user._id
    });

    await task.populate('assignedTo', 'name email avatar');
    await task.populate('createdBy', 'name email');

    res.status(201).json({ task, message: 'Task created' });
  } catch (error) {
    res.status(500).json({ message: 'Error creating task' });
  }
});

// @GET /api/tasks/:id
router.get('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email')
      .populate('project', 'name color');

    if (!task) return res.status(404).json({ message: 'Task not found' });

    const project = await Project.findById(task.project._id || task.project);
    if (!project.isMember(req.user._id)) return res.status(403).json({ message: 'Access denied' });

    res.json({ task });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching task' });
  }
});

// @PUT /api/tasks/:id - Update task
router.put('/:id', [
  body('title').optional().trim().isLength({ min: 2, max: 200 }),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('priority').optional().isIn(['low', 'medium', 'high']),
  body('status').optional().isIn(['todo', 'in_progress', 'done']),
  body('dueDate').optional().isISO8601(),
  body('assignedTo').optional().isMongoId()
], async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const project = await Project.findById(task.project);
    if (!project.isMember(req.user._id)) return res.status(403).json({ message: 'Access denied' });

    const isAdmin = project.isAdmin(req.user._id);
    const isAssignee = task.assignedTo?.toString() === req.user._id.toString();

    // Members can only update status of their assigned tasks
    if (!isAdmin) {
      if (!isAssignee) return res.status(403).json({ message: 'Not authorized to edit this task' });
      // Members can only update status
      const { status } = req.body;
      if (!status) return res.status(400).json({ message: 'Members can only update task status' });
      task.status = status;
    } else {
      // Admins can update everything
      const { title, description, priority, status, dueDate, assignedTo } = req.body;
      if (title) task.title = title;
      if (description !== undefined) task.description = description;
      if (priority) task.priority = priority;
      if (status) task.status = status;
      if (dueDate !== undefined) task.dueDate = dueDate ? new Date(dueDate) : undefined;
      if (assignedTo !== undefined) {
        if (assignedTo && !project.isMember(assignedTo)) {
          return res.status(400).json({ message: 'Assignee must be a project member' });
        }
        task.assignedTo = assignedTo || null;
      }
    }

    await task.save();
    await task.populate('assignedTo', 'name email avatar');
    await task.populate('createdBy', 'name email');

    res.json({ task, message: 'Task updated' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating task' });
  }
});

// @DELETE /api/tasks/:id - Delete task (admin only)
router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const project = await Project.findById(task.project);
    if (!project.isAdmin(req.user._id)) return res.status(403).json({ message: 'Admin access required' });

    await task.deleteOne();
    res.json({ message: 'Task deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting task' });
  }
});

module.exports = router;
