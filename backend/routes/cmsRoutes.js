import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { getContenu, putContenu, uploadMedia } from '../controllers/cmsControllers.js';
import { protect } from '../middleware/authMiddleware.js';
import { staff } from '../middleware/staffMiddleware.js';

const router = express.Router();

// Médias du site (images et vidéos) : même dossier que les autres téléversements.
const uploadDir = path.join(path.resolve(), 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED = {
  '.jpg': ['image/jpeg', 'image/pjpeg'],
  '.jpeg': ['image/jpeg', 'image/pjpeg'],
  '.png': ['image/png'],
  '.webp': ['image/webp'],
  '.mp4': ['video/mp4'],
  '.webm': ['video/webm'],
  '.pdf': ['application/pdf'],
};

const media = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 40) || 'media';
      cb(null, `cms_${base}_${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
    },
  }),
  limits: { fileSize: 80 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const ok = ALLOWED[ext] && ALLOWED[ext].includes((file.mimetype || '').toLowerCase());
    cb(ok ? null : new Error('Format non accepté : JPG, PNG, WEBP, MP4, WEBM ou PDF.'), !!ok);
  },
});

router.post('/media', protect, staff, media.single('file'), uploadMedia);
router.route('/:cle').get(getContenu).put(protect, staff, putContenu);

export default router;
