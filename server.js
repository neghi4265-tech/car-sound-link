const port = process.env.PORT || 3000;
require('http').createServer(require('./app.js')).listen(port, () => console.log('http://localhost:' + port));
