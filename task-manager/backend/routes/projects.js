const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// All routes protected
router.use(protect);

// @GET /api/projects - Get all projects for current user
router.get('/', async (req, res) => {
  try {
    const projects = await Project.find({ 'members.user': req.user._id })
      .populate('members.user', 'name email avatar')
      .populate('createdBy', 'name email')
      .sort('-createdAt');

    // Add task counts
    const projectsWithCounts = await Promise.all(projects.map(async (project) => {
      const taskCount = await Task.countDocuments({ project: project._id });
      const completedCount = await Task.countDocuments({ project: project._id, status: 'done' });
      const obj = project.toObject();
      obj.taskCount = taskCount;
      obj.completedCount = completedCount;
      obj.userRole = project.members.find(m => m.user._id.toString() === req.user._id.toString())?.role;
      return obj;
    }));

    res.json({ projects: projectsWithCounts });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching projects' });
  }
});

// @POST /api/projects - Create project
router.post('/', [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Project name required (2-100 chars)'),
  body('description').optional().trim().isLength({ max: 500 }),
  body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Invalid color format')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

  try {
    const { name, description, color } = req.body;

    const project = await Project.create({
      name,
      description,
      color: color || '#6366f1',
      createdBy: req.user._id,
      members: [{ user: req.user._id, role: 'admin' }]
    });

    await project.populate('members.user', 'name email avatar');
    await project.populate('createdBy', 'name email');

    const obj = project.toObject();
    obj.userRole = 'admin';
    obj.taskCount = 0;
    obj.completedCount = 0;

    res.status(201).json({ project: obj, message: 'Project created successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error creating project' });
  }
});

// @GET /api/projects/:id
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('members.user', 'name email avatar')
      .populate('createdBy', 'name email');

    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!project.isMember(req.user._id)) return res.status(403).json({ message: 'Access denied' });

    const obj = project.toObject();
    obj.userRole = project.members.find(m => m.user._id.toString() === req.user._id.toString())?.role;

    res.json({ project: obj });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching project' });
  }
});

// @PUT /api/projects/:id - Update project (admin only)
router.put('/:id', [
  body('name').optional().trim().isLength({ min: 2, max: 100 }),
  body('description').optional().trim().isLength({ max: 500 }),
  body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/)
], async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!project.isAdmin(req.user._id)) return res.status(403).json({ message: 'Admin access required' });

    const { name, description, color } = req.body;
    if (name) project.name = name;
    if (description !== undefined) project.description = description;
    if (color) project.color = color;

    await project.save();
    await project.populate('members.user', 'name email avatar');

    res.json({ project, message: 'Project updated' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating project' });
  }
});

// @DELETE /api/projects/:id - Delete project (admin only)
router.delete('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!project.isAdmin(req.user._id)) return res.status(403).json({ message: 'Admin access required' });

    await Task.deleteMany({ project: project._id });
    await project.deleteOne();

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting project' });
  }
});

// @POST /api/projects/:id/members - Add member (admin only)
router.post('/:id/members', [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!project.isAdmin(req.user._id)) return res.status(403).json({ message: 'Admin access required' });

    const userToAdd = await User.findOne({ email: req.body.email });
    if (!userToAdd) return res.status(404).json({ message: 'No user found with that email' });

    if (project.isMember(userToAdd._id)) {
      return res.status(409).json({ message: 'User is already a member' });
    }

    project.members.push({ user: userToAdd._id, role: req.body.role || 'member' });
    await project.save();
    await project.populate('members.user', 'name email avatar');

    res.json({ project, message: `${userToAdd.name} added to project` });
  } catch (error) {
    res.status(500).json({ message: 'Error adding member' });
  }
});

// @DELETE /api/projects/:id/members/:userId - Remove member (admin only)
router.delete('/:id/members/:userId', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!project.isAdmin(req.user._id)) return res.status(403).json({ message: 'Admin access required' });

    if (req.params.userId === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot remove yourself from project' });
    }

    project.members = project.members.filter(m => m.user.toString() !== req.params.userId);
    await project.save();
    await project.populate('members.user', 'name email avatar');

    res.json({ project, message: 'Member removed' });
  } catch (error) {
    res.status(500).json({ message: 'Error removing member' });
  }
});

// @PUT /api/projects/:id/members/:userId/role - Change member role (admin only)
router.put('/:id/members/:userId/role', [
  body('role').isIn(['admin', 'member']).withMessage('Role must be admin or member')
], async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });
    if (!project.isAdmin(req.user._id)) return res.status(403).json({ message: 'Admin access required' });

    const member = project.members.find(m => m.user.toString() === req.params.userId);
    if (!member) return res.status(404).json({ message: 'Member not found' });

    member.role = req.body.role;
    await project.save();
    await project.populate('members.user', 'name email avatar');

    res.json({ project, message: 'Role updated' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating role' });
  }
});

module.exports = router;
