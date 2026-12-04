const express = require('express');
const attendeeController = require('../controllers/attendeeController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/exhibitors', attendeeController.searchExhibitors);

router.use(protect);
router.get('/registrations', attendeeController.getMyRegistrations);
router.post('/expos/:expoId/register', attendeeController.registerForExpo);
router.post('/sessions/:sessionId/register', attendeeController.registerForSession);
router.delete('/registrations/:id', attendeeController.cancelRegistration);

router.get('/bookmarks', attendeeController.getMyBookmarks);
router.post('/sessions/:sessionId/bookmark', attendeeController.toggleBookmark);

module.exports = router;
