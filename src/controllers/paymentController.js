import crypto from 'crypto';
import { razorpayInstance } from '../config/razorpay';

// 1. Create a Razorpay Order
export const createOrder = async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt, notes } = req.body;

    if (!amount) {
      return res.status(400).json({ error: 'Amount is required' });
    }

    const options = {
      // Razorpay expects the amount in the smallest currency sub-unit (e.g., Paise for INR)
      amount: Math.round(amount * 100),
      currency: currency,
      receipt: receipt || `receipt_${Date.now()}`,
      notes: notes || {}, // Attach custom metadata like userId or orderId
    };

    const order = await razorpayInstance.orders.create(options);

    res.status(200).json({
      success: true,
      order,
      key_id: process.env.RAZORPAY_KEY_ID, // Safe to pass public key to frontend
    });
  } catch (error) {
    console.error('Razorpay Create Order Error:', error);
    res.status(500).json({ error: error.message || 'Failed to create order' });
  }
};

// 2. Handle Razorpay Webhook Events
export const handleRazorpayWebhook = async (req, res) => {
  try {
    const webhookSignature = req.headers['x-razorpay-signature'];
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    // req.body MUST be the raw unparsed string/buffer to verify HMAC signature
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(req.body)
      .digest('hex');

    if (expectedSignature !== webhookSignature) {
      console.error('Invalid Razorpay Webhook Signature');
      return res.status(400).json({ status: 'error', message: 'Invalid signature' });
    }

    // Parse payload after signature verification passes
    const event = JSON.parse(req.body.toString());

    switch (event.event) {
      case 'order.paid': {
        const orderEntity = event.payload.order.entity;
        const paymentEntity = event.payload.payment.entity;

        console.log(`Order Paid: ${orderEntity.id}`);
        console.log(`Payment ID: ${paymentEntity.id}`);
        console.log(`User ID from Notes: ${orderEntity.notes?.userId}`);

        // TODO: Update your database status to "Paid"
        break;
      }

      case 'payment.failed': {
        const paymentEntity = event.payload.payment.entity;
        console.log(`Payment Failed ID: ${paymentEntity.id}`);
        console.log(`Reason: ${paymentEntity.error_description}`);
        break;
      }

      default:
        console.log(`Unhandled Razorpay event: ${event.event}`);
    }

    // Return 200 OK back to Razorpay
    res.status(200).json({ status: 'ok' });
  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(500).json({ error: error.message });
  }
};