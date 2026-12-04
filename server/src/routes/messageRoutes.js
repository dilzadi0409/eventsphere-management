const express = require('express');
const { body } = require('express-validator');
const messageController = require('../controllers/messageController');
const { protect } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/contacts', messageController.getContacts);
router.get('/', messageController.getMessages);
router.post(
  '/',
  [
    body('receiverId').notEmpty().withMessage('Recipient is required'),
    body('content').trim().notEmpty().withMessage('Message content is required'),
    handleValidation,
  ],
  messageController.sendMessage
);
router.put('/:id/read', messageController.markMessageRead);

module.exports = router;
