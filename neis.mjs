const endpoint = 'https://open.neis.go.kr/hub/mealServiceDietInfo';

function lines(value) {
  return String(value ?? '').split(/<br\s*\/?\s*>|\r?\n/i).map(line => line.trim()).filter(Boolean);
}

export async function fetchMeals(date, { key, signal = AbortSignal.timeout(8000), request = fetch } = {}) {
  const query = new URLSearchParams({
    Type: 'json',
    pIndex: '1',
    pSize: '10',
    ATPT_OFCDC_SC_CODE: 'C10',
    SD_SCHUL_CODE: '7150107',
    MLSV_YMD: date.replaceAll('-', ''),
  });
  if (key) query.set('KEY', key);
  const reply = await request(endpoint + '?' + query, { signal });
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
