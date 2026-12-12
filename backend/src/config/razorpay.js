import Razorpay from 'razorpay';
import { env } from './env.js';
import { generateOpaqueToken } from '../utils/crypto.js';

let razorpayInstance = null;

export function hasRealRazorpayCredentials() {
  return Boolean(
    env.razorpayKeyId &&
      env.razorpayKeySecret &&
      !env.isTest &&
      !env.razorpayKeyId.includes('eventify123')
  );
}

export function getRazorpayClient() {
  if (!hasRealRazorpayCredentials()) {
    return null;
  }
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: env.razorpayKeyId,
      key_secret: env.razorpayKeySecret
    });
  }
  return razorpayInstance;
}

export async function createGatewayOrder({ amountInPaise, currency = 'INR', receipt, notes = {} }) {
  const client = getRazorpayClient();
  if (client) {
    return client.orders.create({
      amount: amountInPaise,
      currency,
      receipt,
      notes
    });
  }

  // Test-mode / offline sandbox deterministic order envelope when external Razorpay keys are not live
  return {
    id: `order_test_${generateOpaqueToken(8)}`,
    entity: 'order',
    amount: amountInPaise,
    currency,
    receipt,
    status: 'created'
  };
}
