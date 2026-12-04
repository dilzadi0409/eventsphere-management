const Expo = require('../models/Expo');
const User = require('../models/User');
const Booth = require('../models/Booth');
const Session = require('../models/Session');
const Registration = require('../models/Registration');
const Bookmark = require('../models/Bookmark');
const ExhibitorApplication = require('../models/ExhibitorApplication');
const Feedback = require('../models/Feedback');

exports.getOverview = async (req, res, next) => {
  try {
    const expoFilter = req.query.expoId ? { expo: req.query.expoId } : {};

    const [
      totalExpos,
      usersByRole,
      totalRegistrations,
      totalBookmarks,
      booths,
      sessions,
      applications,
      openFeedback,
    ] = await Promise.all([
      Expo.countDocuments(),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      Registration.countDocuments({ ...expoFilter, status: 'registered' }),
      Bookmark.countDocuments(expoFilter),
      Booth.find(expoFilter).populate('exhibitor', 'companyName name'),
      Session.find(expoFilter).sort({ registeredCount: -1 }).limit(8),
      ExhibitorApplication.aggregate([
        ...(req.query.expoId ? [{ $match: { expo: require('mongoose').Types.ObjectId.createFromHexString(req.query.expoId) } }] : []),
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Feedback.countDocuments({ status: 'open' }),
    ]);

    const boothStatusMap = { available: 0, reserved: 0, occupied: 0, maintenance: 0 };
    for (const b of booths) {
      boothStatusMap[b.status] = (boothStatusMap[b.status] || 0) + 1;
    }

    const totalBooths = booths.length;
    const allocatedBooths = boothStatusMap.reserved + boothStatusMap.occupied;
    const occupancyRate = totalBooths > 0 ? Math.round((allocatedBooths / totalBooths) * 100) : 0;

    // Session popularity dataset for Recharts
    const sessionPopularity = await Promise.all(
      sessions.map(async (s) => {
        const bookmarkCount = await Bookmark.countDocuments({ session: s._id });
        return {
          name: s.title.length > 22 ? `${s.title.slice(0, 22)}...` : s.title,
          fullTitle: s.title,
          registered: s.registeredCount,
          capacity: s.capacity,
          bookmarks: bookmarkCount,
        };
      })
    );

    // Booth traffic dataset for Recharts
    const boothTraffic = [...booths]
      .sort((a, b) => b.visitCount - a.visitCount)
      .slice(0, 8)
      .map((b) => ({
        name: b.boothNumber,
        company: b.exhibitor?.companyName || b.exhibitor?.name || 'Unassigned',
        visits: b.visitCount,
        status: b.status,
      }));

    // Attendee engagement by expo
    const expos = await Expo.find().select('title').limit(10);
    const attendeeEngagement = await Promise.all(
      expos.map(async (e) => {
        const [expoRegs, sessionRegs, bookmarks] = await Promise.all([
          Registration.countDocuments({ expo: e._id, type: 'expo', status: 'registered' }),
          Registration.countDocuments({ expo: e._id, type: 'session', status: 'registered' }),
          Bookmark.countDocuments({ expo: e._id }),
        ]);
        return {
          name: e.title.length > 18 ? `${e.title.slice(0, 18)}...` : e.title,
          expoRegistrations: expoRegs,
          sessionRegistrations: sessionRegs,
          bookmarks,
        };
      })
    );

    const roleCounts = { admin: 0, exhibitor: 0, attendee: 0 };
    for (const r of usersByRole) {
      roleCounts[r._id] = r.count;
    }

    const applicationStats = { pending: 0, approved: 0, rejected: 0 };
    for (const a of applications) {
      applicationStats[a._id] = a.count;
    }

    res.json({
      success: true,
      kpis: {
        totalExpos,
        totalUsers: roleCounts.admin + roleCounts.exhibitor + roleCounts.attendee,
        roleCounts,
        totalRegistrations,
        totalBookmarks,
        totalBooths,
        allocatedBooths,
        occupancyRate,
        openFeedback,
        applicationStats,
      },
      charts: {
        sessionPopularity,
        boothTraffic,
        attendeeEngagement,
        boothStatusDistribution: Object.entries(boothStatusMap).map(([status, count]) => ({
          name: status.charAt(0).toUpperCase() + status.slice(1),
          value: count,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
};
