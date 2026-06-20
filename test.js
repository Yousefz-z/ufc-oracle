const axios = require('axios');

async function testEndpoint() {
    try {
        const response = await axios.post('http://localhost:3000/api/analyze', {
            fighter1: "Jon Jones",
            fighter2: "Ciryl Gane"
        });
        console.log(response.data.analysis);
    } catch (error) {
        console.error("Error:", error.response ? error.response.data : error.message);
    }
}

testEndpoint();