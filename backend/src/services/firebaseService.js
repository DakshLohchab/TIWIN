export async function sendPushNotification(tokens, payload) {
  return {
    sent: Array.isArray(tokens) ? tokens.length : 0,
    mocked: true,
    payload
  };
}
