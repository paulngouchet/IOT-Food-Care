// Login of the page: one password from the environment, then a session in a cookie
const crypto = require('crypto');
const path = require('path');
const express = require('express');
const { rateLimit } = require('express-rate-limit');

const SESSION_TIME = 12 * 3600 * 1000; // ms
const sessions = new Map();            // hash of the cookie -> end of the session
const hash = text => crypto.createHash('sha256').update(text).digest();

// For the pages and for socket.io, both send the cookie
function loggedIn(req) {
	const cookie = /(?:^|;\s*)food=([0-9a-f]{64})/.exec(req.headers.cookie || '');
	const end = cookie && sessions.get(hash(cookie[1]).toString('hex'));
	return !!end && end > Date.now();
}

// POST /login. 10 wrong passwords per minute maximum
function addLogin(app, password) {
	const limit = rateLimit({ windowMs: 60 * 1000, limit: 10, skipSuccessfulRequests: true });
	app.post('/login', limit, express.urlencoded({ extended: false, limit: '1kb' }), function(req, res) {
		const sent = req.body && typeof req.body.password === 'string' ? req.body.password : '';
		// Same time for a good or a wrong password
		if (!crypto.timingSafeEqual(hash(sent), hash(password))) return res.status(401).sendFile(path.join(__dirname, 'login.html'));
		const token = crypto.randomBytes(32).toString('hex');
		sessions.forEach((end, key) => { if (end < Date.now()) sessions.delete(key); });
		sessions.set(hash(token).toString('hex'), Date.now() + SESSION_TIME);
		res.cookie('food', token, { httpOnly: true, sameSite: 'strict', maxAge: SESSION_TIME });
		res.redirect(303, '/');
	});
}

module.exports = { loggedIn, addLogin };
