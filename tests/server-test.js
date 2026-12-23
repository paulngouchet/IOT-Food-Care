// The real server with a fake Wio cloud
const assert = require('assert');
const { describe, it, before, after } = require('node:test');
const { io } = require('socket.io-client');

Object.assign(process.env, { WIO_ACCESS_TOKEN: 'fake', APP_PASSWORD: 'only for the tests', PORT: '0', TEMPERATURE_LIMIT: '45' });
const realFetch = global.fetch;
let calls = 0;
let cloud = url => new Response(JSON.stringify({ humidity: 50, fahrenheit_degree: 60, lux: 7 }));
global.fetch = async (url, options) => String(url).includes('seeed.io') ? (calls++, cloud(String(url))) : realFetch(url, options);

const server = require('../communication');
let base;
const login = password => fetch(base + '/login', { method: 'POST', redirect: 'manual', body: new URLSearchParams({ password }) });
const connect = headers => new Promise((resolve, reject) => {
	const socket = io(base, { extraHeaders: headers, transports: ['websocket'], reconnection: false });
	socket.on('connect', () => resolve(socket));
	socket.on('connect_error', reject);
});
const ask = socket => new Promise(r => { socket.once('chat message', r); socket.emit('chat message', '0'); });

describe('server', function() {
	let cookie;
	before(async function() {
		if (!server.listening) await new Promise(r => server.once('listening', r));
		base = 'http://127.0.0.1:' + server.address().port;
	});
	after(() => { server.close(); setTimeout(() => process.exit(), 200).unref(); });

	it('gives nothing without the login', async function() {
		assert.ok(!(await (await fetch(base + '/')).text()).includes('message-list'));
		await assert.rejects(connect({}));
		assert.strictEqual((await login('wrong')).status, 401);
		assert.strictEqual(calls, 0);
		cookie = (await login('only for the tests')).headers.getSetCookie()[0].split(';')[0];
		await assert.rejects(connect({ cookie, origin: 'http://other.example' }));
		assert.ok((await (await fetch(base + '/', { headers: { cookie } })).text()).includes('message-list'));
	});

	it('gives the 3 values, one reading for the pages opened together', async function() {
		const pages = [await connect({ cookie }), await connect({ cookie })];
		const answers = await Promise.all(pages.map(ask));
		assert.deepStrictEqual(answers[0], { data: [50, 60, 7], limits: [40, 45] });
		assert.deepStrictEqual(answers[1], answers[0]);
		assert.strictEqual(calls, 3);
		pages.forEach(p => p.close());
	});

	it('stays alive when the cloud is down or does not send json', async function() {
		const page = await connect({ cookie });
		for (const bad of [() => { throw new Error('down'); }, () => new Response('<html>')]) {
			cloud = bad;
			await new Promise(r => setTimeout(r, 1600));
			assert.deepStrictEqual((await ask(page)).data, [null, null, null]);
		}
		page.close();
	});
});
