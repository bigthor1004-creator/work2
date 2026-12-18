import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { fetchMeals as fetchNeisMeals } from './neis.mjs';

const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/neis.mjs', ['neis.mjs', 'text/javascript; charset=utf-8']],
  ['/hero.jpg', ['hero.jpg', 'image/jpeg']],
]);
const port = Number(process.env.PORT || 3000);


function json(response, code, body) {
  response.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01') return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function fetchMeals(date, request = fetch) {
  return fetchNeisMeals(date, { key: process.env.NEIS_API_KEY, request });
}

export function createApp(loadMeals = fetchMeals) {
  return createServer(async (request, response) => {
    if (request.method !== 'GET') {
      response.writeHead(405, { Allow: 'GET' }).end();
      return;
    }
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname === '/api/meals') {
      const date = url.searchParams.get('date') ?? '';
      if (!validDate(date)) {
        json(response, 400, { error: '올바른 날짜를 선택해 주세요.' });
        return;
      }
      try {
        json(response, 200, { meals: await loadMeals(date) });
      } catch (error) {
        console.error('NEIS:', error.message);
        json(response, 502, { error: '나이스에 연결하지 못했습니다. 잠시 후 다시 조회해 주세요.' });
      }
      return;
    }

    const asset = assets.get(url.pathname);
    if (!asset) {
      response.writeHead(404).end();
      return;
    }
    const [file, type] = asset;
    try {
      const content = await readFile(new URL(file, import.meta.url));
      response.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
      response.end(content);
    } catch (error) {
      console.error(error.message);
      response.writeHead(500).end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
}
