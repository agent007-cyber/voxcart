export default function handler(request, response) {
  const apiKey = process.env.GEMINI_API_KEY || '';
  response.status(200).json({ apiKey });
}
