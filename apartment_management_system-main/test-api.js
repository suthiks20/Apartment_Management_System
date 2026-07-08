require('dotenv').config();
const axios = require('axios');

(async () => {
  const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiYWFhYWFhYWEtYmJiYi1jY2NjLWRkZGQtZWVlZWVlZWVlZWVlIiwicm9sZSI6IkFETUlOIiwic29jaWV0eV9pZCI6MSwiZW1haWwiOiJhZG1pbkBleGFtcGxlLmNvbSIsImlhdCI6MTc4MTA4NjczMiwiZXhwIjoxNzgxMTczMTMyfQ.d5fI_wq6abWn_zjzzomtI7RVvs73Ad351jrJGp8zc6Y';
  
  try {
    const res = await axios.get('http://localhost:4444/v1/complaints?society_id=1&page=1&page_size=10', {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    console.log('API Response - Status:', res.status);
    console.log('Response Data:');
    console.log(JSON.stringify(res.data, null, 2));
  } catch (err) {
    console.error('Error:', err.response?.data || err.message);
  }
})();
