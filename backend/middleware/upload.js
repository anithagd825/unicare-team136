const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { ALLOWED_UPLOAD_MIMES, MAX_UPLOAD_BYTES } = require('../config/constants');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const safeExt = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `doc-${uniqueSuffix}${safeExt}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (ALLOWED_UPLOAD_MIMES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error('Unsupported file type. Allowed formats: PDF, PNG, JPG, DOCX, TXT.');
    err.statusCode = 400;
    cb(err, false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 5,
  },
});

module.exports = { upload, uploadDir };
