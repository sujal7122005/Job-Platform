const express = require('express');
const { authenticate } = require('../middlewares/auth.middleware');
const { uploadResumeMiddleware } = require('../middlewares/upload.middleware');
const userController = require('../controllers/user.controller');

const router = express.Router();

router.use(authenticate);

router.post('/resume', uploadResumeMiddleware(true), userController.uploadResume);
router.get('/resume', userController.getResume);

module.exports = router;
