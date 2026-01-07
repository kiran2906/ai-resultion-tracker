export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Check if API key exists
  const apiKey = process.env.ANTHROPIC_API_KEY;
  
  if (!apiKey) {
    console.error('ANTHROPIC_API_KEY is not set');
    return res.status(500).json({ 
      error: 'Server configuration error',
      message: 'API key not configured. Please contact administrator.'
    });
  }

  // Verify API key format
  if (!apiKey.startsWith('sk-ant-')) {
    console.error('Invalid API key format');
    return res.status(500).json({ 
      error: 'Server configuration error',
      message: 'Invalid API key format.'
    });
  }

  console.log('API Key is present and valid format');
  console.log('API Key prefix:', apiKey.substring(0, 20) + '...');

  try {
    console.log('Making request to Anthropic API...');
    
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(req.body)
    });

    console.log('Anthropic API response status:', response.status);

    const data = await response.json();
    
    if (!response.ok) {
      console.error('Anthropic API error:', JSON.stringify(data, null, 2));
      return res.status(response.status).json({
        error: 'Anthropic API Error',
        status: response.status,
        details: data
      });
    }
    
    console.log('Success! Returning data to client');
    return res.status(200).json(data);
    
  } catch (error) {
    console.error('Proxy error:', error);
    return res.status(500).json({ 
      error: 'Internal server error', 
      message: error.message,
      stack: error.stack
    });
  }
}