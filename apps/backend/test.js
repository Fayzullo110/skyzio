
// Simple test script for the backend
const fetch = require('node-fetch');

async function testBackend() {
  try {
    // Test health endpoint
    const health = await fetch('http://localhost:8080/health');
    const healthData = await health.json();
    console.log('✅ Health:', healthData);
    
    // Test search endpoint (will use mock data without API keys)
    const search = await fetch('http://localhost:8080/api/search/flights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'TAS',
        to: 'DXB', 
        date: '2025-08-20',
        passengers: 1,
        excludeAirlines: ['PC', 'FR']
      })
    });
    const searchData = await search.json();
    console.log('✅ Search:', searchData.results?.length || 0, 'flights found');
    console.log('✅ Excluded airlines:', searchData.excludedAirlines);
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testBackend();
