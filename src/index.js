import express from 'express';
import prisma from './lib/prisma.js';

const app = express();
app.use(express.json());

// Sample health check endpoint
app.get('/api/health', async (req, res) => {
  res.json({ status: 'ok', database: 'connected' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
