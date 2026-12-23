// Server of the page: reads the 3 sensors of the Wio board and gives the values to the pages that ask
var path = require('path');
var express=require('express');
var app = express();
var http = require('http').Server(app);
var { loggedIn, addLogin } = require('./login');

// Token of the Wio board, the 3 sensors are on the same board. It comes from the environment (see .env.example)
var wio_token = process.env.WIO_ACCESS_TOKEN;
var password = process.env.APP_PASSWORD;
if (!wio_token || !password) {
	console.error('Set WIO_ACCESS_TOKEN and APP_PASSWORD before starting, see .env.example');
	process.exit(1);
}
// Alert above these values. Without a temperature limit there is no alert on it
var limits = [Number(process.env.HUMIDITY_LIMIT || 40), process.env.TEMPERATURE_LIMIT ? Number(process.env.TEMPERATURE_LIMIT) : null];
if (Number.isNaN(limits[0]) || Number.isNaN(limits[1])) {
	console.error('HUMIDITY_LIMIT and TEMPERATURE_LIMIT must be numbers');
	process.exit(1);
}

var io = require('socket.io')(http, {
	// The page of another site can open a websocket with the cookie of the user, so its address is checked
	allowRequest: function(req, callback) {
		var same = false;
		try { same = new URL(req.headers.origin || 'http://' + req.headers.host).host === req.headers.host; } catch (e) {}
		callback(null, same && loggedIn(req));
	}
});

// The pages opened at the same time share one reading, the Wio cloud is not called for each of them
var reading = null;
var readAt = 0;
function read_all() {
	if (!reading || Date.now() - readAt > 1500) {
		readAt = Date.now();
		reading = Promise.all([read_hum(), read_temp(), read_light()]);
	}
	return reading;
}

io.on('connection', function(socket) {
	console.log('a user connected');
	socket.on('chat message', function(msg) {
		// Waiting for the 3 answers instead of 1.5 seconds, a slow sensor was giving an old value
		read_all().then(function(to_send) {
			// Only to the page that asked, with io.emit each page received the values of all the others
			socket.emit('chat message', { data: to_send, limits: limits });
		});
	});
});

// Read one value of a sensor, gives null when the call fails so the page shows nothing
async function read_sensor(url, field) {
	try {
		// The token goes in the address, so the address is never written in the log
		var answer = await fetch(url + '?' + new URLSearchParams({ access_token: wio_token }), { signal: AbortSignal.timeout(10000) });
		var value = (await answer.json())[field];
		return value === undefined ? null : value;
	} catch (e) {
		// Wio cloud down or not sending JSON, this was stopping the server
		console.error('Can not read ' + field, e.name);
		return null;
	}
}

function read_hum(){
	return read_sensor("https://us.wio.seeed.io/v1/node/GroveTempHumD0/humidity", 'humidity');
}

function read_temp() {
	return read_sensor("https://us.wio.seeed.io/v1/node/GroveTempHumD0/temperature_f", 'fahrenheit_degree');
}

function read_light() {
	return read_sensor("https://us.wio.seeed.io/v1/node/GroveLuminanceA0/luminance", 'lux');
}

app.use(express.static(path.join(__dirname, 'src')));
addLogin(app, password);

app.get('/', function(req, res) {
	res.sendFile(path.join(__dirname, loggedIn(req) ? 'index.html' : 'login.html'));
});

// Only this computer. Set HOST=0.0.0.0 to open the page from another one
http.listen(process.env.PORT || 3000, process.env.HOST || '127.0.0.1', function(){
	console.log('listening on *:' + http.address().port);
});
module.exports = http;
