export default async function handler(req, res) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  
  return res.status(200).json({
    hasApiKey: !!apiKey,
    keyPrefix: apiKey ? apiKey.substring(0, 15) + '...' : 'NOT SET',
    allEnvKeys: Object.keys(process.env).filter(key => key.includes('ANTHROPIC'))
  });
}