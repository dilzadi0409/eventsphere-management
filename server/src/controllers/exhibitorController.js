const ExhibitorApplication = require('../models/ExhibitorApplication');
const Booth = require('../models/Booth');
const Expo = require('../models/Expo');
const User = require('../models/User');
const { getPagination, paginationMeta } = require('../utils/pagination');
const { broadcastNotifications } = require('../utils/notify');

exports.getMyApplications = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = { exhibitor: req.user._id };
    if (req.query.status) filter.status = req.query.status;

    const [applications, total] = await Promise.all([
      ExhibitorApplication.find(filter)
        .populate('expo', 'title startDate endDate location status')
        .populate('assignedBooth', 'boothNumber size price status position productsShowcased staffInfo')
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

exports.applyForExpo = async (req, res, next) => {
  try {
    const {
      expoId,
      companyName,
      category,
      description,
      productsServices,
      contactEmail,
      contactPhone = '',
      website = '',
      preferredBoothSize = 'medium',
    } = req.body;

    const expo = await Expo.findById(expoId);
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }

    const existing = await ExhibitorApplication.findOne({
      expo: expoId,
      exhibitor: req.user._id,
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'You have already submitted an application for this expo',
      });
    }

    let parsedProducts = [];
    if (Array.isArray(productsServices)) {
      parsedProducts = productsServices;
    } else if (typeof productsServices === 'string') {
      parsedProducts = productsServices
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    let logoUrl = req.user.logoUrl || '';
    const documents = [];

    if (req.files) {
      if (req.files.logo && req.files.logo[0]) {
        logoUrl = `/uploads/${req.files.logo[0].filename}`;
      }
      if (req.files.documents) {
        for (const doc of req.files.documents) {
          documents.push({
            filename: doc.filename,
            originalName: doc.originalname,
            url: `/uploads/${doc.filename}`,
            mimetype: doc.mimetype,
          });
        }
      }
    }

    const application = await ExhibitorApplication.create({
      expo: expoId,
      exhibitor: req.user._id,
      companyName: companyName || req.user.companyName,
      category: category || req.user.category || 'General',
      description,
      productsServices: parsedProducts,
      contactEmail: contactEmail || req.user.email,
      contactPhone: contactPhone || req.user.phone,
      website: website || req.user.website,
      logoUrl,
      documents,
      preferredBoothSize,
    });

    // Sync user company profile fields if empty
    await User.findByIdAndUpdate(req.user._id, {
      companyName: companyName || req.user.companyName,
      category: category || req.user.category,
      ...(logoUrl ? { logoUrl } : {}),
    });

    const admins = await User.find({ role: 'admin' }).distinct('_id');
    const io = req.app.get('io');
    await broadcastNotifications(io, admins, {
      title: 'New Exhibitor Application',
      message: `${application.companyName} applied for ${expo.title}.`,
      type: 'application',
      link: '/admin/exhibitors',
    });

    res.status(201).json({ success: true, application });
  } catch (err) {
    next(err);
  }
};

exports.getMyBooths = async (req, res, next) => {
  try {
    const booths = await Booth.find({ exhibitor: req.user._id })
      .populate('expo', 'title startDate endDate location status')
      .sort({ createdAt: -1 });
    res.json({ success: true, booths });
  } catch (err) {
    next(err);
  }
};

exports.reserveBooth = async (req, res, next) => {
  try {
    const { expoId, boothId } = req.params;

    const application = await ExhibitorApplication.findOne({
      expo: expoId,
      exhibitor: req.user._id,
      status: 'approved',
    });

    if (!application) {
      return res.status(403).json({
        success: false,
        message: 'You must have an approved exhibitor application for this expo before reserving a booth',
      });
    }

    const booth = await Booth.findOne({ _id: boothId, expo: expoId });
    if (!booth) {
      return res.status(404).json({ success: false, message: 'Booth not found' });
    }
    if (booth.status !== 'available') {
      return res.status(400).json({ success: false, message: 'Booth is no longer available' });
    }

    // Release previously reserved/assigned booth for this application if switching
    if (application.assignedBooth && String(application.assignedBooth) !== String(booth._id)) {
      await Booth.findByIdAndUpdate(application.assignedBooth, {
        status: 'available',
        exhibitor: null,
        application: null,
      });
    }

    booth.status = 'reserved';
    booth.exhibitor = req.user._id;
    booth.application = application._id;
    booth.productsShowcased = application.productsServices;
    await booth.save();

    application.assignedBooth = booth._id;
    await application.save();

    const populated = await Booth.findById(booth._id)
      .populate('exhibitor', 'name email companyName category logoUrl')
      .populate('expo', 'title location startDate');

    const io = req.app.get('io');
    if (io) {
      io.to(`expo:${expoId}`).emit('booth:updated', populated);
    }

    res.json({ success: true, booth: populated });
  } catch (err) {
    next(err);
  }
};

exports.updateMyBooth = async (req, res, next) => {
  try {
    const booth = await Booth.findOne({
      _id: req.params.boothId,
      exhibitor: req.user._id,
    });

    if (!booth) {
      return res.status(404).json({ success: false, message: 'Booth not found or not assigned to you' });
    }

    if (req.body.productsShowcased !== undefined) {
      booth.productsShowcased = Array.isArray(req.body.productsShowcased)
        ? req.body.productsShowcased
        : String(req.body.productsShowcased)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }

    if (Array.isArray(req.body.staffInfo)) {
      booth.staffInfo = req.body.staffInfo.filter((s) => s && s.name);
    }

    if (req.body.notes !== undefined) {
      booth.notes = req.body.notes;
    }

    await booth.save();
    const populated = await Booth.findById(booth._id)
      .populate('exhibitor', 'name email companyName category logoUrl')
      .populate('expo', 'title location startDate');

    const io = req.app.get('io');
    if (io) {
      io.to(`expo:${booth.expo}`).emit('booth:updated', populated);
    }

    res.json({ success: true, booth: populated });
  } catch (err) {
    next(err);
  }
};

exports.getNeighboringExhibitors = async (req, res, next) => {
  try {
    const { expoId } = req.params;
    const booths = await Booth.find({
      expo: expoId,
      exhibitor: { $ne: null, $ne: req.user._id },
      status: { $in: ['reserved', 'occupied'] },
    }).populate('exhibitor', 'name email companyName category phone logoUrl');

    res.json({ success: true, neighbors: booths });
  } catch (err) {
    next(err);
  }
};
