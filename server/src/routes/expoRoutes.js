const express = require('express');
const expoController = require('../controllers/expoController');

const router = express.Router();

router.get('/', expoController.getExpos);
router.get('/:id', expoController.getExpoById);
router.get('/:id/booths', expoController.getExpoBooths);
router.post('/:id/booths/:boothId/visit', expoController.recordBoothVisit);
router.get('/:id/sessions', expoController.getExpoSessions);
router.get('/:id/exhibitors', expoController.getExpoExhibitors);

module.exports = router;
