const express = require('express');
const { body } = require('express-validator');
const exhibitorController = require('../controllers/exhibitorController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

router.use(protect, authorize('exhibitor'));

router.get('/applications', exhibitorController.getMyApplications);
router.post(
  '/applications',
  upload.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'documents', maxCount: 5 },
  ]),
  [
    body('expoId').notEmpty().withMessage('Expo selection is required'),
    body('companyName').trim().notEmpty().withMessage('Company name is required'),
    body('category').trim().notEmpty().withMessage('Category is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('contactEmail').isEmail().withMessage('Valid contact email is required'),
    handleValidation,
  ],
  exhibitorController.applyForExpo
);

router.get('/booths', exhibitorController.getMyBooths);
router.post('/expos/:expoId/booths/:boothId/reserve', exhibitorController.reserveBooth);
router.put('/booths/:boothId', exhibitorController.updateMyBooth);
router.get('/expos/:expoId/neighbors', exhibitorController.getNeighboringExhibitors);

module.exports = router;
