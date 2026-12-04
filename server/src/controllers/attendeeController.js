const crypto = require('crypto');
const Expo = require('../models/Expo');
const Session = require('../models/Session');
const Registration = require('../models/Registration');
const Bookmark = require('../models/Bookmark');
const ExhibitorApplication = require('../models/ExhibitorApplication');
const { getPagination, paginationMeta } = require('../utils/pagination');
const { createNotification } = require('../utils/notify');

exports.getMyRegistrations = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query, 20);
    const filter = { user: req.user._id };
    if (req.query.type) filter.type = req.query.type;

    const [registrations, total] = await Promise.all([
      Registration.find(filter)
        .populate('expo', 'title startDate endDate location status')
        .populate('session', 'title topic speaker location startTime endTime category')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Registration.countDocuments(filter),
    ]);

    res.json({
      success: true,
      registrations,
      pagination: paginationMeta(total, page, limit),
    });
  } catch (err) {
    next(err);
  }
};

exports.registerForExpo = async (req, res, next) => {
  try {
    const expo = await Expo.findById(req.params.expoId);
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }

    const existing = await Registration.findOne({
      user: req.user._id,
      expo: expo._id,
      session: null,
      type: 'expo',
      status: 'registered',
    });

    if (existing) {
      return res.status(409).json({ success: false, message: 'Already registered for this expo' });
    }

    const ticketCode = `EXP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const registration = await Registration.findOneAndUpdate(
      { user: req.user._id, expo: expo._id, session: null, type: 'expo' },
      { status: 'registered', ticketCode },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    const io = req.app.get('io');
    await createNotification(io, {
      userId: req.user._id,
      title: 'Expo Registration Confirmed',
      message: `You are registered for ${expo.title}. Ticket code: ${ticketCode}`,
      type: 'expo',
      link: `/expos/${expo._id}`,
    });

    res.status(201).json({ success: true, registration });
  } catch (err) {
    next(err);
  }
};

exports.registerForSession = async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.sessionId).populate('expo', 'title');
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    const existing = await Registration.findOne({
      user: req.user._id,
      session: session._id,
      type: 'session',
      status: 'registered',
    });

    if (existing) {
      return res.status(409).json({ success: false, message: 'Already registered for this session' });
    }

    if (session.registeredCount >= session.capacity) {
      return res.status(400).json({ success: false, message: 'Session has reached full capacity' });
    }

    const ticketCode = `SES-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const registration = await Registration.findOneAndUpdate(
      { user: req.user._id, expo: session.expo._id, session: session._id, type: 'session' },
      { status: 'registered', ticketCode },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    session.registeredCount += 1;
    await session.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`expo:${session.expo._id}`).emit('schedule:updated', { action: 'updated', session });
    }

    await createNotification(io, {
      userId: req.user._id,
      title: 'Session Registration Confirmed',
      message: `Seat reserved for "${session.title}" at ${session.location}.`,
      type: 'schedule',
      link: `/expos/${session.expo._id}`,
    });

    res.status(201).json({ success: true, registration, session });
  } catch (err) {
    next(err);
  }
};

exports.cancelRegistration = async (req, res, next) => {
  try {
    const registration = await Registration.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!registration) {
      return res.status(404).json({ success: false, message: 'Registration not found' });
    }

    if (registration.status === 'cancelled') {
      return res.json({ success: true, registration });
    }

    registration.status = 'cancelled';
    await registration.save();

    if (registration.type === 'session' && registration.session) {
      const session = await Session.findByIdAndUpdate(
        registration.session,
        { $inc: { registeredCount: -1 } },
        { new: true }
      );
      if (session && session.registeredCount < 0) {
        session.registeredCount = 0;
        await session.save();
      }
      const io = req.app.get('io');
      if (io && session) {
        io.to(`expo:${session.expo}`).emit('schedule:updated', { action: 'updated', session });
      }
    }

    res.json({ success: true, registration });
  } catch (err) {
    next(err);
  }
};

exports.getMyBookmarks = async (req, res, next) => {
  try {
    const bookmarks = await Bookmark.find({ user: req.user._id })
      .populate('expo', 'title startDate location')
      .populate('session', 'title topic speaker location startTime endTime category')
      .sort({ createdAt: -1 });
    res.json({ success: true, bookmarks });
  } catch (err) {
    next(err);
  }
};

exports.toggleBookmark = async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    const existing = await Bookmark.findOne({
      user: req.user._id,
      session: session._id,
    });

    if (existing) {
      await existing.deleteOne();
      return res.json({ success: true, bookmarked: false, message: 'Bookmark removed' });
    }

    const bookmark = await Bookmark.create({
      user: req.user._id,
      expo: session.expo,
      session: session._id,
    });

    const io = req.app.get('io');
    await createNotification(io, {
      userId: req.user._id,
      title: 'Session Bookmarked & Reminder Set',
      message: `Reminder set for "${session.title}" starting ${new Date(
        session.startTime
      ).toLocaleString()}.`,
      type: 'reminder',
      link: `/expos/${session.expo}`,
    });

    res.status(201).json({ success: true, bookmarked: true, bookmark });
  } catch (err) {
    next(err);
  }
};

exports.searchExhibitors = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query, 12);
    const filter = { status: 'approved' };

    if (req.query.expoId) filter.expo = req.query.expoId;
    if (req.query.category) {
      filter.category = { $regex: req.query.category, $options: 'i' };
    }
    if (req.query.product) {
      filter.productsServices = { $elemMatch: { $regex: req.query.product, $options: 'i' } };
    }
    if (req.query.keyword) {
      const kw = req.query.keyword;
      filter.$or = [
        { companyName: { $regex: kw, $options: 'i' } },
        { description: { $regex: kw, $options: 'i' } },
        { category: { $regex: kw, $options: 'i' } },
        { productsServices: { $elemMatch: { $regex: kw, $options: 'i' } } },
      ];
    }

    const [exhibitors, total] = await Promise.all([
      ExhibitorApplication.find(filter)
        .populate('expo', 'title location startDate')
        .populate('exhibitor', 'name email logoUrl phone website')
        .populate('assignedBooth', 'boothNumber size position productsShowcased staffInfo')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      ExhibitorApplication.countDocuments(filter),
    ]);

    res.json({
      success: true,
      exhibitors,
      pagination: paginationMeta(total, page, limit),
    });
  } catch (err) {
    next(err);
  }
};
