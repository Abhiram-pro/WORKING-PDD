// Simple mock server for development
// Run with: node mock-server.js

const http = require('http');
const PORT = 8080;

const server = http.createServer((req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Health check endpoint
  if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }

  // Mock predict endpoint
  if (req.url === '/predict' && req.method === 'POST') {
    // Simulate processing delay
    setTimeout(() => {
      // Randomly return healthy or diseased
      const predictions = ['healthy', 'diseased', 'healthy', 'healthy'];
      const prediction = predictions[Math.floor(Math.random() * predictions.length)];
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        prediction: prediction,
        confidence: 0.85 + Math.random() * 0.15,
        message: `Plant appears to be ${prediction}`
      }));
    }, 1000);
    return;
  }

  // Mock ESP trigger endpoint
  if (req.url === '/trigger-esp' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      console.log('ESP trigger request:', body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: true,
        message: 'Mock spray triggered successfully'
      }));
    });
    return;
  }

  // 404 for other routes
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`🚀 Mock server running at http://localhost:${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/health`);
  console.log(`   Predict: POST http://localhost:${PORT}/predict`);
  console.log(`   Trigger: POST http://localhost:${PORT}/trigger-esp`);
});
