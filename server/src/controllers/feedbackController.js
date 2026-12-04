const Feedback = require('../models/Feedback');
const User = require('../models/User');
const { getPagination, paginationMeta } = require('../utils/pagination');
const { createNotification, broadcastNotifications } = require('../utils/notify');

exports.submitFeedback = async (req, res, next) => {
  try {
    const { expoId = null, category = 'general', subject, message, rating = 5 } = req.body;
    const feedback = await Feedback.create({
      user: req.user._id,
      expo: expoId || null,
      category,
      subject,
      message,
      rating,
    });

    const admins = await User.find({ role: 'admin' }).distinct('_id');
    const io = req.app.get('io');
    await broadcastNotifications(io, admins, {
      title: 'New Feedback / Support Request',
      message: `${req.user.name} submitted (${category}): ${subject}`,
      type: 'system',
      link: '/admin/feedback',
    });

    res.status(201).json({ success: true, feedback });
  } catch (err) {
    next(err);
  }
};

exports.getMyFeedback = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query, 10);
    const filter = { user: req.user._id };

    const [feedbackList, total] = await Promise.all([
      Feedback.find(filter)
        .populate('expo', 'title')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Feedback.countDocuments(filter),
    ]);

    res.json({
      success: true,
      feedback: feedbackList,
      pagination: paginationMeta(total, page, limit),
    });
  } catch (err) {
    next(err);
  }
};

exports.getAllFeedback = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query, 15);
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.category) filter.category = req.query.category;

    const [feedbackList, total] = await Promise.all([
      Feedback.find(filter)
        .populate('user', 'name email role companyName')
        .populate('expo', 'title')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Feedback.countDocuments(filter),
    ]);

    res.json({
      success: true,
      feedback: feedbackList,
      pagination: paginationMeta(total, page, limit),
    });
  } catch (err) {
    next(err);
  }
};

exports.updateFeedback = async (req, res, next) => {
  try {
    const { status, adminResponse } = req.body;
    const feedback = await Feedback.findByIdAndUpdate(
      req.params.id,
      { ...(status ? { status } : {}), ...(adminResponse !== undefined ? { adminResponse } : {}) },
      { new: true, runValidators: true }
    ).populate('user', 'name email role');

    if (!feedback) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }

    const io = req.app.get('io');
    await createNotification(io, {
      userId: feedback.user._id,
      title: 'Support / Feedback Updated',
      message: `Your submission "${feedback.subject}" is now marked as ${feedback.status}.`,
      type: 'system',
      link: '/feedback',
    });

    res.json({ success: true, feedback });
  } catch (err) {
    next(err);
  }
};
