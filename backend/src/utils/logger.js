const isTest = process.env.NODE_ENV === 'test';

export function redactSensitiveUrl(rawUrl = '') {
  return String(rawUrl)
    .replace(/(\/api\/auth\/(?:verify-email|reset-password)\/)[^/?#]+/gi, '$1[REDACTED]')
    .replace(/([?&](?:token|resetToken|verificationToken)=)[^&#]+/gi, '$1[REDACTED]');
}

export const logger = {
  info(message, meta = undefined) {
    if (isTest) return;
    if (meta) {
      console.log(JSON.stringify({ level: 'info', time: new Date().toISOString(), message, ...meta }));
    } else {
      console.log(JSON.stringify({ level: 'info', time: new Date().toISOString(), message }));
    }
  },
  warn(message, meta = undefined) {
    if (isTest) return;
    console.warn(JSON.stringify({ level: 'warn', time: new Date().toISOString(), message, ...(meta || {}) }));
  },
  error(message, meta = undefined) {
    if (isTest && process.env.DEBUG_TEST_LOGS !== 'true') return;
    console.error(JSON.stringify({ level: 'error', time: new Date().toISOString(), message, ...(meta || {}) }));
  }
};
