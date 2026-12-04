const Notification = require('../models/Notification');

/**
 * Create a persistent notification and emit a real-time socket event to the user room.
 */
async function createNotification(io, { userId, title, message, type = 'system', link = '' }) {
  const notification = await Notification.create({
    user: userId,
    title,
    message,
    type,
    link,
  });

  if (io) {
    io.to(`user:${userId.toString()}`).emit('notification:new', notification);
  }

  return notification;
}

/**
 * Create notifications for multiple users and emit real-time socket events.
 */
async function broadcastNotifications(io, userIds, { title, message, type = 'system', link = '' }) {
  const uniqueIds = [...new Set(userIds.map((id) => id.toString()))];
  if (uniqueIds.length === 0) return [];

  const docs = uniqueIds.map((uid) => ({
    user: uid,
    title,
    message,
    type,
    link,
  }));

  const created = await Notification.insertMany(docs);
  if (io) {
    created.forEach((n) => {
      io.to(`user:${n.user.toString()}`).emit('notification:new', n);
    });
  }
  return created;
}

module.exports = { createNotification, broadcastNotifications };
