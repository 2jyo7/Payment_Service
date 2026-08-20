import express from 'express';
import { createOrder, handleRazorpayWebhook } from '../controllers/paymentController';

const router = express.Router();

// JSON route for order creation
router.post('/create-order', express.json(), createOrder);

// Raw buffer route for Razorpay webhook validation
router.post('/webhook', express.raw({ type: 'application/json' }), handleRazorpayWebhook);

export default router;