const jwt = require('jsonwebtoken');

/**
 * Initialize Socket.io with JWT-authenticated user rooms and expo rooms.
 */
function setupSocket(io) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (token) {
        const decoded = jwt.verify(
          token,
          process.env.JWT_SECRET || 'eventsphere_dev_jwt_secret_2026_secure_key'
        );
        socket.userId = decoded.id;
        socket.userRole = decoded.role;
      }
      next();
    } catch {
      next();
    }
  });

  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }
    if (socket.userRole === 'admin') {
      socket.join('role:admin');
    }

    socket.on('expo:join', (expoId) => {
      if (expoId) {
        socket.join(`expo:${expoId}`);
      }
    });

    socket.on('expo:leave', (expoId) => {
      if (expoId) {
        socket.leave(`expo:${expoId}`);
      }
    });

    socket.on('disconnect', () => {});
  });
}

module.exports = setupSocket;
