const ENDPOINT = 'https://api.deepseek.com/chat/completions';
const OPTIONS = { model: 'deepseek-flash', thinking: { type: 'disabled' } };
const HTTP_MESSAGES = {
  401: 'DeepSeek API Key 无效，请在设置中检查。',
  402: 'DeepSeek 账户余额不足。',
  429: '请求太多，请稍等一下再试。'
};

export class DeepSeekError extends Error {
  constructor(status) {
    super(HTTP_MESSAGES[status] || `DeepSeek 返回错误（HTTP ${status}），请重试。`);
    this.status = status;
  }
}

export async function requestDeepSeek(apiKey, options, signal) {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.trim()}`
    },
    body: JSON.stringify({ ...OPTIONS, ...options }),
    signal
  });
  if (!response.ok) throw new DeepSeekError(response.status);
  const data = await response.json();
  return data.choices?.[0]?.message?.content;
}
