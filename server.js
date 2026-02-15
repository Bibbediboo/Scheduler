import http from "http";
import { parse } from "url";
import { StringDecoder } from "string_decoder";
import { template } from './templates/template.js';
import fs from 'fs';
import path from 'path';
import {fileURLToPath } from 'url';

const PORT = 3003;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const filePath = path.join(__dirname, 'data.json');

// ---- configuration ----
const MINUTES_PER_HOUR = 60
const BLOCK_HOURS = 2;
const DAY_START_HOURS = 10;
const DAY_END_HOURS = 20;
const BLOCK_MINUTES = BLOCK_HOURS * MINUTES_PER_HOUR;
const DAY_START = DAY_START_HOURS * MINUTES_PER_HOUR;
const DAY_END = DAY_END_HOURS * MINUTES_PER_HOUR;

async function readFromFile() {
	try {
		const result = await fs.promises.readFile(filePath, 'utf8');
		return result.trim() ? result : '{}';
	} catch (err) {
		if (err.code === 'ENOENT') {
			await fs.promises.writeFile(filePath, '{}');
			return '{}';
		}
		throw err;
	}
}

async function saveToFile(data) {
	await fs.promises.writeFile(filePath, JSON.stringify(data, null, 2));
}

async function fileExists() {
	try {
		await fs.access(filePath);
		return true;
	} catch { return false; }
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

const MEMBERS = ["Stefan", "Sibi", "Simon", "Sascha", "Klaus"];

// ---- server ----
http.createServer(async (req, res) => {
	const parsed = parse(req.url, true);
	
	if (req.url === '/client.js') {
		serveStatic(
			res,
			path.join(__dirname, 'public', 'client.js'),
			'application/javascript'
		);
		return;
	}
	if (req.url === '/styles.css') {
		serveStatic(
			res,
			path.join(__dirname, 'public', 'styles.css'),
			'text/css'
		);
		return;
	}
	
	if (req.method === 'GET' && req.url === '/api/data') {
		res.writeHead(200, { 'Content-Type': 'application/json' });
		res.end(await readFromFile());
		return;
	}
	if (req.method === 'POST' && req.url === '/api/data') {
		let body = '';
		
		req.on('data', chunk => {body += chunk.toString();});
		
		req.on('end', () => {
			const parsedData = JSON.parse(body);
			saveToFile(parsedData);
			
			res.writeHead(200, { 'Content-Type': 'application/json' });
			res.end(JSON.stringify({ received: parsedData }));
		});
		return;
	}
	
	if (req.method === "GET" && parsed.pathname === "/") {
	  const name = parsed.query.name;
	  if(!name) {
		  res.writeHead(400, {"Content-Type": "text/plain"});
		  res.end("Fick dich. Nutz den Link, den ich dir geschickt hab.");
		  return;
	  }
	  if(MEMBERS.indexOf(name) <= -1) {
		  res.writeHead(400, {"Content-Type": "text/plain"});
		  res.end("Versuchen wir uns etwa reinzuhacken? Eine Briefbombe ist unterwegs. Arschloch.");
		  return;
	  }
    const html = template(name);
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store"
    });
    res.end(html);
    return;
  }

  res.writeHead(404);
  res.end("Not found");
}).listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
