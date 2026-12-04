const Expo = require('../models/Expo');
const Booth = require('../models/Booth');
const ExhibitorApplication = require('../models/ExhibitorApplication');
const Session = require('../models/Session');
const Registration = require('../models/Registration');
const Bookmark = require('../models/Bookmark');
const User = require('../models/User');
const { getPagination, paginationMeta } = require('../utils/pagination');
const { createNotification, broadcastNotifications } = require('../utils/notify');

// --- EXPO MANAGEMENT ---

exports.createExpo = async (req, res, next) => {
  try {
    const expo = await Expo.create({
      ...req.body,
      createdBy: req.user._id,
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('expo:created', expo);
    }

    res.status(201).json({ success: true, expo });
  } catch (err) {
    next(err);
  }
};

exports.updateExpo = async (req, res, next) => {
  try {
    const expo = await Expo.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`expo:${expo._id}`).emit('expo:updated', expo);
      io.emit('expos:changed', { expoId: expo._id, expo });
    }

    const regs = await Registration.find({ expo: expo._id }).distinct('user');
    if (regs.length > 0) {
      await broadcastNotifications(io, regs, {
        title: 'Expo Details Updated',
        message: `${expo.title} details have been updated. Check the latest event info.`,
        type: 'expo',
        link: `/expos/${expo._id}`,
      });
    }

    res.json({ success: true, expo });
  } catch (err) {
    next(err);
  }
};

exports.deleteExpo = async (req, res, next) => {
  try {
    const expo = await Expo.findById(req.params.id);
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }

    await Promise.all([
      Booth.deleteMany({ expo: expo._id }),
      Session.deleteMany({ expo: expo._id }),
      ExhibitorApplication.deleteMany({ expo: expo._id }),
      Registration.deleteMany({ expo: expo._id }),
      Bookmark.deleteMany({ expo: expo._id }),
      expo.deleteOne(),
    ]);

    const io = req.app.get('io');
    if (io) {
      io.emit('expo:deleted', { expoId: expo._id });
    }

    res.json({ success: true, message: 'Expo and related records deleted' });
  } catch (err) {
    next(err);
  }
};

// --- FLOOR PLAN / BOOTH MANAGEMENT ---

exports.createBooth = async (req, res, next) => {
  try {
    const expo = await Expo.findById(req.params.id);
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }

    const booth = await Booth.create({
      ...req.body,
      expo: expo._id,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`expo:${expo._id}`).emit('booth:updated', booth);
    }

    res.status(201).json({ success: true, booth });
  } catch (err) {
    next(err);
  }
};

exports.generateBoothGrid = async (req, res, next) => {
  try {
    const expo = await Expo.findById(req.params.id);
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }

    const rows = Number(req.body.rows) || expo.floorPlanRows || 3;
    const cols = Number(req.body.cols) || expo.floorPlanCols || 4;
    const basePrice = Number(req.body.basePrice) || 500;
    const prefix = req.body.prefix || 'B';

    const existingBooths = await Booth.find({ expo: expo._id }).select('boothNumber');
    const existingNumbers = new Set(existingBooths.map((b) => b.boothNumber));

    const toCreate = [];
    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        const boothNumber = `${prefix}${r}0${c}`;
        if (!existingNumbers.has(boothNumber)) {
          const size = r === 1 ? 'large' : c % 2 === 0 ? 'medium' : 'small';
          const price = size === 'large' ? basePrice * 1.8 : size === 'medium' ? basePrice * 1.2 : basePrice;
          toCreate.push({
            expo: expo._id,
            boothNumber,
            size,
            dimensions: size === 'large' ? '20x20 ft' : size === 'medium' ? '15x15 ft' : '10x10 ft',
            price: Math.round(price),
            position: { row: r, col: c, zone: r === 1 ? 'VIP Front' : 'Main Hall' },
            status: 'available',
          });
        }
      }
    }

    const created = toCreate.length ? await Booth.insertMany(toCreate) : [];
    const io = req.app.get('io');
    if (io && created.length > 0) {
      io.to(`expo:${expo._id}`).emit('booth:grid_generated', { expoId: expo._id, count: created.length });
    }

    res.status(201).json({ success: true, createdCount: created.length, booths: created });
  } catch (err) {
    next(err);
  }
};

exports.updateBooth = async (req, res, next) => {
  try {
    const booth = await Booth.findById(req.params.boothId);
    if (!booth) {
      return res.status(404).json({ success: false, message: 'Booth not found' });
    }

    const updates = { ...req.body };
    if (req.body.exhibitorId !== undefined) {
      if (req.body.exhibitorId) {
        updates.exhibitor = req.body.exhibitorId;
        updates.status = req.body.status || 'occupied';
      } else {
        updates.exhibitor = null;
        updates.application = null;
        updates.status = 'available';
      }
    }

    const updated = await Booth.findByIdAndUpdate(req.params.boothId, updates, {
      new: true,
      runValidators: true,
    }).populate('exhibitor', 'name email companyName category logoUrl');

    const io = req.app.get('io');
    if (io) {
      io.to(`expo:${updated.expo}`).emit('booth:updated', updated);
    }

    if (req.body.exhibitorId) {
      await createNotification(io, {
        userId: req.body.exhibitorId,
        title: 'Booth Assigned',
        message: `Booth ${updated.boothNumber} has been allocated to your company.`,
        type: 'booth',
        link: '/exhibitor/booths',
      });
    }

    res.json({ success: true, booth: updated });
  } catch (err) {
    next(err);
  }
};

exports.deleteBooth = async (req, res, next) => {
  try {
    const booth = await Booth.findByIdAndDelete(req.params.boothId);
    if (!booth) {
      return res.status(404).json({ success: false, message: 'Booth not found' });
    }

    await ExhibitorApplication.updateMany(
      { assignedBooth: booth._id },
      { $set: { assignedBooth: null } }
    );

    const io = req.app.get('io');
    if (io) {
      io.to(`expo:${booth.expo}`).emit('booth:deleted', { boothId: booth._id });
    }

    res.json({ success: true, message: 'Booth deleted' });
  } catch (err) {
    next(err);
  }
};

// --- EXHIBITOR APPLICATION MANAGEMENT ---

exports.getApplications = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.query.expoId) filter.expo = req.query.expoId;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      filter.$or = [
        { companyName: { $regex: req.query.search, $options: 'i' } },
        { category: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const [applications, total] = await Promise.all([
      ExhibitorApplication.find(filter)
        .populate('expo', 'title startDate location')
        .populate('exhibitor', 'name email phone logoUrl')
        .populate('assignedBooth', 'boothNumber size price status position')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      ExhibitorApplication.countDocuments(filter),
    ]);

    res.json({
      success: true,
      applications,
      pagination: paginationMeta(total, page, limit),
    });
  } catch (err) {
    next(err);
  }
};

exports.reviewApplication = async (req, res, next) => {
  try {
    const { status, adminNotes = '', boothId } = req.body;
    const application = await ExhibitorApplication.findById(req.params.id).populate('expo', 'title');
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    application.status = status;
    application.adminNotes = adminNotes;

    const io = req.app.get('io');

    if (status === 'approved' && boothId) {
      const booth = await Booth.findOne({ _id: boothId, expo: application.expo._id });
      if (!booth) {
        return res.status(404).json({ success: false, message: 'Selected booth not found for this expo' });
      }
      if (booth.status !== 'available' && String(booth.exhibitor) !== String(application.exhibitor)) {
        return res.status(400).json({ success: false, message: 'Selected booth is not available' });
      }

      // Release previous booth if reassigned
      if (application.assignedBooth && String(application.assignedBooth) !== String(booth._id)) {
        await Booth.findByIdAndUpdate(application.assignedBooth, {
          status: 'available',
          exhibitor: null,
          application: null,
        });
      }

      booth.status = 'occupied';
      booth.exhibitor = application.exhibitor;
      booth.application = application._id;
      booth.productsShowcased = application.productsServices;
      await booth.save();

      application.assignedBooth = booth._id;

      if (io) {
        const populatedBooth = await Booth.findById(booth._id).populate(
          'exhibitor',
          'name email companyName category logoUrl'
        );
        io.to(`expo:${application.expo._id}`).emit('booth:updated', populatedBooth);
      }
    }

    await application.save();

    await createNotification(io, {
      userId: application.exhibitor,
      title: `Application ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      message: `Your exhibitor application for ${application.expo.title} was ${status}.${
        adminNotes ? ` Note: ${adminNotes}` : ''
      }`,
      type: 'application',
      link: '/exhibitor',
    });

    if (io) {
      io.to(`user:${application.exhibitor}`).emit('application:updated', application);
    }

    const updated = await ExhibitorApplication.findById(application._id)
      .populate('expo', 'title startDate location')
      .populate('exhibitor', 'name email phone logoUrl')
      .populate('assignedBooth', 'boothNumber size price status position');

    res.json({ success: true, application: updated });
  } catch (err) {
    next(err);
  }
};

// --- SCHEDULE / SESSION MANAGEMENT ---

exports.createSession = async (req, res, next) => {
  try {
    const expo = await Expo.findById(req.params.id);
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }

    const session = await Session.create({
      ...req.body,
      expo: expo._id,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`expo:${expo._id}`).emit('schedule:updated', { action: 'created', session });
    }

    res.status(201).json({ success: true, session });
  } catch (err) {
    next(err);
  }
};

exports.updateSession = async (req, res, next) => {
  try {
    const session = await Session.findByIdAndUpdate(req.params.sessionId, req.body, {
      new: true,
      runValidators: true,
    });

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`expo:${session.expo}`).emit('schedule:updated', { action: 'updated', session });
    }

    const [regUsers, bookmarkUsers] = await Promise.all([
      Registration.find({ session: session._id, status: 'registered' }).distinct('user'),
      Bookmark.find({ session: session._id }).distinct('user'),
    ]);

    const notifyUserIds = [...regUsers, ...bookmarkUsers];
    if (notifyUserIds.length > 0) {
      await broadcastNotifications(io, notifyUserIds, {
        title: 'Session Schedule Updated',
        message: `Session "${session.title}" has been updated (${session.location}).`,
        type: 'schedule',
        link: `/expos/${session.expo}`,
      });
    }

    res.json({ success: true, session });
  } catch (err) {
    next(err);
  }
};

exports.deleteSession = async (req, res, next) => {
  try {
    const session = await Session.findByIdAndDelete(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    await Promise.all([
      Registration.deleteMany({ session: session._id }),
      Bookmark.deleteMany({ session: session._id }),
    ]);

    const io = req.app.get('io');
    if (io) {
      io.to(`expo:${session.expo}`).emit('schedule:updated', {
        action: 'deleted',
        sessionId: session._id,
      });
    }

    res.json({ success: true, message: 'Session deleted' });
  } catch (err) {
    next(err);
  }
};

// --- USER LIST FOR ADMIN ---

exports.getUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query, 20);
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { companyName: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      users,
      pagination: paginationMeta(total, page, limit),
    });
  } catch (err) {
    next(err);
  }
};
