const Message = require('../models/Message');
const User = require('../models/User');
const { getPagination, paginationMeta } = require('../utils/pagination');
const { createNotification } = require('../utils/notify');

exports.getContacts = async (req, res, next) => {
  try {
    let filter = { _id: { $ne: req.user._id } };

    if (req.user.role === 'attendee') {
      filter.role = { $in: ['exhibitor', 'admin'] };
    } else if (req.user.role === 'exhibitor') {
      filter.role = { $in: ['admin', 'exhibitor'] };
    }

    const contacts = await User.find(filter)
      .select('name email role companyName category logoUrl')
      .sort({ role: 1, name: 1 })
      .limit(100);

    res.json({ success: true, contacts });
  } catch (err) {
    next(err);
  }
};

exports.getMessages = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query, 30);
    const filter = {
      $or: [{ sender: req.user._id }, { receiver: req.user._id }],
    };

    if (req.query.peerId) {
      filter.$or = [
        { sender: req.user._id, receiver: req.query.peerId },
        { sender: req.query.peerId, receiver: req.user._id },
      ];
    }

    if (req.query.expoId) {
      filter.expo = req.query.expoId;
    }

    const [messages, total] = await Promise.all([
      Message.find(filter)
        .populate('sender', 'name email role companyName logoUrl')
        .populate('receiver', 'name email role companyName logoUrl')
        .populate('expo', 'title')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Message.countDocuments(filter),
    ]);

    res.json({
      success: true,
      messages,
      pagination: paginationMeta(total, page, limit),
    });
  } catch (err) {
    next(err);
  }
};

exports.sendMessage = async (req, res, next) => {
  try {
    const { receiverId, expoId = null, subject = 'Message', content, channel = 'inquiry' } = req.body;

    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ success: false, message: 'Recipient user not found' });
    }

    const message = await Message.create({
      sender: req.user._id,
      receiver: receiver._id,
      expo: expoId || null,
      subject,
      content,
      channel,
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'name email role companyName logoUrl')
      .populate('receiver', 'name email role companyName logoUrl')
      .populate('expo', 'title');

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${receiver._id}`).emit('message:new', populated);
    }

    await createNotification(io, {
      userId: receiver._id,
      title: `New message from ${req.user.companyName || req.user.name}`,
      message: subject || content.slice(0, 80),
      type: 'message',
      link: receiver.role === 'exhibitor' ? '/exhibitor/messages' : '/attendee/messages',
    });

    res.status(201).json({ success: true, message: populated });
  } catch (err) {
    next(err);
  }
};

exports.markMessageRead = async (req, res, next) => {
  try {
    const message = await Message.findOneAndUpdate(
      { _id: req.params.id, receiver: req.user._id },
      { read: true },
      { new: true }
    );
    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }
    res.json({ success: true, message });
  } catch (err) {
    next(err);
  }
};
