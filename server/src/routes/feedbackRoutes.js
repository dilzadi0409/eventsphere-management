const express = require('express');
const { body } = require('express-validator');
const feedbackController = require('../controllers/feedbackController');
const { protect, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  [
    body('subject').trim().notEmpty().withMessage('Subject is required'),
    body('message').trim().notEmpty().withMessage('Message is required'),
    body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Rating must be 1 to 5'),
    handleValidation,
  ],
  feedbackController.submitFeedback
);

router.get('/mine', feedbackController.getMyFeedback);
router.get('/', authorize('admin'), feedbackController.getAllFeedback);
router.put(
  '/:id',
  authorize('admin'),
  [
    body('status')
      .optional()
      .isIn(['open', 'in_progress', 'resolved'])
      .withMessage('Invalid status'),
    handleValidation,
  ],
  feedbackController.updateFeedback
);

module.exports = router;
