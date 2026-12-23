// Server of the food room monitor, port 3000: gives the page and sends the sensor values to it with socket.io
// The sensors are connected to a Seeed Wio board, the values come from the Wio cloud
var express=require('express');
var app = require('express')();
var http = require('http').Server(app);
var io = require('socket.io')(http);
var request=require('request');
// Last humidity, temperature (F) and light, shared by all the pages
var text0 ;
var text1;
var text2;

// One connection per open page
io.on('connection', function(socket) {
	console.log('a user connected');
  	socket.on('disconnect', function() {});
	//sp.write(Buffer([0x02]))
  	// The page asks for new values with this message, msg is not used
  	socket.on('chat message', function(msg) {
		setTimeout(read_hum, 100)
		setTimeout(read_temp, 100)
		setTimeout(read_light, 100)
		// Waiting 1.5 seconds for the 3 answers, then sending what we have to every page
		setTimeout(function () {
			var to_send = [text0, text1, text2];
			io.emit('chat message', { data: to_send});
			//console.log(to_send)
			}, 1500)
  		});
});

// Read the humidity in %, the access token of the board is masked in the url
function read_hum(){
	request.get("https://us.wio.seeed.io/v1/node/GroveTempHumD0/humidity?access_token=**************",function(err,res,body) {
		// body is undefined when the call fails, JSON.parse then stops the server
		var value = JSON.parse(body).humidity
		console.log(value);
		text0 = value
		return text0 ;
	});
}

// Read the temperature in fahrenheit
function read_temp() {
	request.get("https://us.wio.seeed.io/v1/node/GroveTempHumD0/temperature_f?access_token=**********",function(err,res,body) {
		var value = JSON.parse(body).fahrenheit_degree
  		console.log(value);
		text1 = value;
		return text1 ;
	});
}

// Read the light level in lux
function read_light() {
	request.get("https://us.wio.seeed.io/v1/node/GroveLuminanceA0/luminance?access_token=********",function(err,res,body){
		var value = JSON.parse(body).lux
  		console.log(value)
		//text2 = "The light level is " + value.toString() ;
		text2 = value;
    		//return body["lux"]
		return text2 ;
	});
}


// Gives style.css of the src folder
app.use(express.static('src'));

// The page
app.get('/', function(req, res) {
	res.sendFile('index.html' , { 
		root : __dirname
	});
});

http.listen(3000, function(){
  console.log('listening on *:3000');
});
