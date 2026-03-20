import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import { ensureUploadDir } from './config/paths.js';
import authRoutes from './routes/authRoutes.js';
import callRoutes from './routes/callRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

if (!process.env.JWT_SECRET) {
  console.error('Missing JWT_SECRET — set it in .env');
  process.exit(1);
}

ensureUploadDir();

const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
app.use(
  cors({
    origin: corsOrigin.split(',').map((o) => o.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'sales-call-analyzer-api' });
});

app.use('/api/auth', authRoutes);
app.use('/api', callRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
});
