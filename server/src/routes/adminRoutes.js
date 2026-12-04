const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.use(protect, authorize('admin'));

// Expos
router.post(
  '/expos',
  [
    body('title').trim().notEmpty().withMessage('Expo title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('startDate').isISO8601().withMessage('Valid start date is required'),
    body('endDate').isISO8601().withMessage('Valid end date is required'),
    handleValidation,
  ],
  adminController.createExpo
);
router.put('/expos/:id', adminController.updateExpo);
router.delete('/expos/:id', adminController.deleteExpo);

// Booths / Floor plan
router.post(
  '/expos/:id/booths',
  [
    body('boothNumber').trim().notEmpty().withMessage('Booth number is required'),
    body('price').isNumeric().withMessage('Price must be a number'),
    body('position.row').isInt({ min: 1 }).withMessage('Row must be >= 1'),
    body('position.col').isInt({ min: 1 }).withMessage('Column must be >= 1'),
    handleValidation,
  ],
  adminController.createBooth
);
router.post('/expos/:id/booths/generate', adminController.generateBoothGrid);
router.put('/booths/:boothId', adminController.updateBooth);
router.delete('/booths/:boothId', adminController.deleteBooth);

// Applications
router.get('/applications', adminController.getApplications);
router.put(
  '/applications/:id/review',
  [
    body('status').isIn(['approved', 'rejected']).withMessage('Status must be approved or rejected'),
    handleValidation,
  ],
  adminController.reviewApplication
);

// Sessions / Schedule
router.post(
  '/expos/:id/sessions',
  [
    body('title').trim().notEmpty().withMessage('Session title is required'),
    body('topic').trim().notEmpty().withMessage('Topic is required'),
    body('speaker.name').trim().notEmpty().withMessage('Speaker name is required'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('startTime').isISO8601().withMessage('Valid start time is required'),
    body('endTime').isISO8601().withMessage('Valid end time is required'),
    handleValidation,
  ],
  adminController.createSession
);
router.put('/sessions/:sessionId', adminController.updateSession);
router.delete('/sessions/:sessionId', adminController.deleteSession);

// Users
router.get('/users', adminController.getUsers);

module.exports = router;
