import { http } from '@ams/utils';

export async function askGemini(
  question: string,
  context: string,
  conversationHistory: string = '',
  societyName: string = 'the society',
): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const response = await (http as any).post('/copilot/ask', {
    question,
    context,
    conversationHistory,
    societyName,
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (response.data as any)?.answer ?? 'Sorry, I could not get an answer right now.';
}
