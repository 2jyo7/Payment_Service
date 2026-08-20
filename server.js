import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import paymentRoutes from './src/routes/paymentRoutes';

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || '*',
  credentials: true,
}));

// Mount payment service routes
app.use('/api/payments', paymentRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Razorpay Payment Microservice running on port ${PORT}`));