const Expo = require('../models/Expo');
const Booth = require('../models/Booth');
const Session = require('../models/Session');
const ExhibitorApplication = require('../models/ExhibitorApplication');
const { getPagination, paginationMeta } = require('../utils/pagination');

exports.getExpos = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query, 10);
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      filter.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { theme: { $regex: req.query.search, $options: 'i' } },
        { location: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const [expos, total] = await Promise.all([
      Expo.find(filter)
        .populate('createdBy', 'name email')
        .sort({ startDate: 1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Expo.countDocuments(filter),
    ]);

    res.json({
      success: true,
      expos,
      pagination: paginationMeta(total, page, limit),
    });
  } catch (err) {
    next(err);
  }
};

exports.getExpoById = async (req, res, next) => {
  try {
    const expo = await Expo.findById(req.params.id).populate('createdBy', 'name email');
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }

    const [boothsCount, availableBoothsCount, sessionsCount, exhibitorsCount] = await Promise.all([
      Booth.countDocuments({ expo: expo._id }),
      Booth.countDocuments({ expo: expo._id, status: 'available' }),
      Session.countDocuments({ expo: expo._id }),
      ExhibitorApplication.countDocuments({ expo: expo._id, status: 'approved' }),
    ]);

    res.json({
      success: true,
      expo,
      stats: {
        boothsCount,
        availableBoothsCount,
        sessionsCount,
        exhibitorsCount,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getExpoBooths = async (req, res, next) => {
  try {
    const booths = await Booth.find({ expo: req.params.id })
      .populate('exhibitor', 'name email companyName category phone website logoUrl bio productsServices')
      .sort({ 'position.row': 1, 'position.col': 1, boothNumber: 1 });

    res.json({ success: true, booths });
  } catch (err) {
    next(err);
  }
};

exports.recordBoothVisit = async (req, res, next) => {
  try {
    const booth = await Booth.findOneAndUpdate(
      { _id: req.params.boothId, expo: req.params.id },
      { $inc: { visitCount: 1 } },
      { new: true }
    ).populate('exhibitor', 'name email companyName category logoUrl');

    if (!booth) {
      return res.status(404).json({ success: false, message: 'Booth not found' });
    }

    const io = req.app.get('io');
    if (io) {
      io.to('role:admin').emit('analytics:booth_visit', {
        boothId: booth._id,
        boothNumber: booth.boothNumber,
        visitCount: booth.visitCount,
      });
    }

    res.json({ success: true, booth });
  } catch (err) {
    next(err);
  }
};

exports.getExpoSessions = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query, 50);
    const filter = { expo: req.params.id };
    if (req.query.category) filter.category = req.query.category;
    if (req.query.search) {
      filter.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { topic: { $regex: req.query.search, $options: 'i' } },
        { 'speaker.name': { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const [sessions, total] = await Promise.all([
      Session.find(filter).sort({ startTime: 1 }).skip(skip).limit(limit),
      Session.countDocuments(filter),
    ]);

    res.json({
      success: true,
      sessions,
      pagination: paginationMeta(total, page, limit),
    });
  } catch (err) {
    next(err);
  }
};

exports.getExpoExhibitors = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query, 12);
    const filter = { expo: req.params.id, status: 'approved' };

    if (req.query.category) {
      filter.category = { $regex: req.query.category, $options: 'i' };
    }
    if (req.query.product) {
      filter.productsServices = { $elemMatch: { $regex: req.query.product, $options: 'i' } };
    }
    if (req.query.keyword) {
      filter.$or = [
        { companyName: { $regex: req.query.keyword, $options: 'i' } },
        { description: { $regex: req.query.keyword, $options: 'i' } },
        { category: { $regex: req.query.keyword, $options: 'i' } },
        { productsServices: { $elemMatch: { $regex: req.query.keyword, $options: 'i' } } },
      ];
    }

    const [exhibitors, total] = await Promise.all([
      ExhibitorApplication.find(filter)
        .populate('exhibitor', 'name email phone website logoUrl bio')
        .populate('assignedBooth', 'boothNumber size position productsShowcased staffInfo')
        .sort({ companyName: 1 })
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
