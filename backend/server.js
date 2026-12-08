const http = require('http');

const PORT = process.env.PORT || 3000;
const ENV = process.env.APP_ENV || 'development';

function createServer() {
    return http.createServer((req, res) => {
        res.setHeader('Access-Control-Allow-Origin', '*');
        if (req.url === '/api/health')
        {
            res.writeHead(200, {'Content-Type': 'application/json'});
            res.end(JSON.stringify({status: 'ok', environment: ENV}));
            return;
        }
        res.writeHead(404, {'Content-Type': 'application/json'});
        res.end(JSON.stringify({error: 'Not Found'}));

    });
}

if (require.main === module) {
    createServer().listen(PORT, () => console.log(`API returning on port ${PORT} (${ENV})`));
}
module.exports = {createServer};