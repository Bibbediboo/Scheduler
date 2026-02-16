import http from "http";
import { parse } from "url";
import { template } from './templates/template.js';
import fs from 'fs';
import path from 'path';
import {fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ---- configuration ----
const MINUTES_PER_HOUR = 60
const BLOCK_HOURS = 2;
const DAY_START_HOURS = 10;
const DAY_END_HOURS = 20;
const BLOCK_MINUTES = BLOCK_HOURS * MINUTES_PER_HOUR;
const DAY_START = DAY_START_HOURS * MINUTES_PER_HOUR;
const DAY_END = DAY_END_HOURS * MINUTES_PER_HOUR;

async function readFromFile(type) {
	const filePath = path.join(__dirname, `${type}.json`);
	const defaultContent = {};
	try {
		return await readFile(filePath, defaultContent);
	} catch (err) {
		if (err.code === 'ENOENT') {
			await fs.promises.writeFile(filePath, JSON.stringify(defaultContent));
			return defaultContent;
		}
		throw err;
	}
}

async function readFile(filePath, defaultContent) {
	const data = await fs.promises.readFile(filePath, 'utf8');
	return data.trim() ? JSON.parse(data) : defaultContent;
}


async function saveToFile(data, type) {
	const filePath = path.join(__dirname, type + ".json");
	await fs.promises.writeFile(filePath, JSON.stringify(data, null, 2));
}

function serveStatic(res, filePath, contentType) {
	fs.readFile(filePath, (err, data) => {
		if (err) {
			res.writeHead(404);
			res.end();
			return;
		}
		res.writeHead(200, { 'Content-Type': contentType });
		res.end(data);
	});
}

function serveStaticFile(res, url) {
	return serveStatic(
		res,
		path.join(__dirname, 'public', url.slice(1)),
		CONTENT_TYPES[url]
	);
}

function isKeyValid(key) {
	PARTICIPANTS.forEach(participant => {
		if(participant.key === key){
			return true;
		}
	});
	return false;
}

function handlePageLoad(key, res) {
	if(!key) {
		res.writeHead(400, {"Content-Type": "text/plain"});
		res.end("Fick dich. Nutz den Link, den ich dir geschickt hab.");
		return;
	}
	if(isKeyValid(key)) {
		res.writeHead(400, {"Content-Type": "text/plain"});
		res.end("Versuchen wir uns etwa reinzuhacken? Eine Briefbombe ist unterwegs. Arschloch.");
		return;
	}
	res.writeHead(200, {
		"Content-Type": "text/html; charset=utf-8",
		"Cache-Control": "no-store"
	});
	res.end(template(key));
}

async function handleGet(req, res, parsed) {
	let result = false;
	if (req.method !== 'GET'){} else 
	if(req.url === '/api/data') {
		res.writeHead(200, { 'Content-Type': 'application/json' });
		res.end(JSON.stringify(await readFromFile('data')));
		result = true;
	} else if (parsed.pathname === "/") {
		handlePageLoad(parsed.query.key, res);
		result = true;
	}
	return result;
}

function getRequestBody(req) {
	return new Promise((resolve, reject) => {
		let body = '';

		req.on('data', chunk => body += chunk);
		req.on('end', () => resolve(body));
		req.on('error', reject);
	});
}

async function handlePost(req, res) {
	if (req.method !== 'POST' || req.url !== '/api/data') {
		return false;
	}

	const body = await getRequestBody(req);
	const parsedData = JSON.parse(body);

	await saveToFile(parsedData, 'data');

	res.writeHead(200, { 'Content-Type': 'application/json' });
	res.end(JSON.stringify({ received: parsedData }));

	return true;
}

function isStatic(url){
	return STATICS.includes(url);
}


const CONFIG = await readFromFile('config');
const SCHEDULES = (await readFromFile('schedules'))["SCHEDULES"];
console.log(SCHEDULES[0]);
const PARTICIPANTS = SCHEDULES[0]["PARTICIPANTS"];

const STATICS = ['/client.js', '/styles.css']
const CONTENT_TYPES = {'/client.js' : 'application/json', '/styles.css' : 'text/css'};

const routes = {
	GET: handleGet,
	POST: handlePost
};
http.createServer(async (req, res) => {
	const {url, method} = req;
	const parsed = parse(url, true);
	
	if (isStatic(url)) {
		return serveStaticFile(res, url);
	}
	
	const handler = routes[method];
	if (handler && await handler(req, res, parsed)) return;

	res.writeHead(404);
	res.end("Not found");
}).listen(CONFIG["PORT"], () => {
  console.log(`Server running at http://localhost:${CONFIG["PORT"]}`);
});
