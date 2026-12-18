import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/hero.jpg', ['hero.jpg', 'image/jpeg']],
]);
const port = Number(process.env.PORT || 3000);
const endpoint = 'https://open.neis.go.kr/hub/mealServiceDietInfo';

function json(response, code, body) {
  response.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01') return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function lines(value) {
  return String(value ?? '').split(/<br\s*\/?\s*>|\r?\n/i).map(line => line.trim()).filter(Boolean);
}

export async function fetchMeals(date, request = fetch) {
  const query = new URLSearchParams({
    Type: 'json',
    pIndex: '1',
    pSize: '10',
    ATPT_OFCDC_SC_CODE: 'C10',
    SD_SCHUL_CODE: '7150107',
    MLSV_YMD: date.replaceAll('-', ''),
  });
  if (process.env.NEIS_API_KEY) query.set('KEY', process.env.NEIS_API_KEY);
  const reply = await request(endpoint + '?' + query, { signal: AbortSignal.timeout(8000) });
  if (!reply.ok) throw new Error('Upstream HTTP ' + reply.status);

  const data = await reply.json();
  const blocks = data.mealServiceDietInfo ?? [];
  const code = data.RESULT?.CODE ?? blocks.find(block => block.head)
    ?.head.find(entry => entry.RESULT)?.RESULT.CODE;
  if (code === 'INFO-200') return [];
  const rows = blocks.find(block => Array.isArray(block.row))?.row;
  if (code !== 'INFO-000' || !rows) throw new Error('Upstream result ' + (code || 'unknown'));
  return rows.sort((a, b) => Number(a.MMEAL_SC_CODE) - Number(b.MMEAL_SC_CODE)).map(row => ({
    name: row.MMEAL_SC_NM || '급식',
    dishes: lines(row.DDISH_NM),
    calories: row.CAL_INFO || '',
    nutrition: lines(row.NTR_INFO),
    origins: lines(row.ORPLC_INFO),
  }));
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

