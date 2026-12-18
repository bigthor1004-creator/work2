import { fetchMeals as fetchNeisMeals } from './neis.mjs';

const form = document.querySelector('#search');
const dateInput = document.querySelector('#date');
const heading = document.querySelector('#selected-date');
const status = document.querySelector('#status');
const meals = document.querySelector('#meals');
const koreanDate = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: 'long',
  day: 'numeric', weekday: 'long',
});
const isoDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
});
const allergens = [
  '', '난류', '우유', '메밀', '땅콩', '대두', '밀', '고등어', '게', '새우',
  '돼지고기', '복숭아', '토마토', '아황산류', '호두', '닭고기', '쇠고기',
  '오징어', '조개류', '잣',
];
let activeRequest;

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function renderMeal(meal) {
  const card = element('article', '', 'meal');
  const title = element('div', '', 'meal-heading');
  title.append(element('h3', meal.name));
  if (meal.calories) title.append(element('span', meal.calories, 'calories'));
  card.append(title);

  const list = element('ul', '', 'dishes');
  for (const dish of meal.dishes) {
    const item = element('li');
    const match = dish.match(/\s*\(((?:\d+\.)*\d+\.?)\)\s*$/);
    item.append(element('span', match ? dish.slice(0, match.index) : dish));
    if (match) {
      const names = match[1].split('.').filter(Boolean).map(code => allergens[Number(code)] || code);
      item.append(element('small', '알레르기 · ' + [...new Set(names)].join(', ')));
    }
    list.append(item);
  }
  card.append(list);

  for (const [label, values] of [['영양 정보', meal.nutrition], ['원산지 정보', meal.origins]]) {
    if (!values.length) continue;
    const detail = element('details');
    const entries = element('ul', '', 'detail-list');
    entries.append(...values.map(value => element('li', value)));
    detail.append(element('summary', label), entries);
    card.append(detail);
  }
  return card;
}

async function loadMeals(date, signal) {
  if (['127.0.0.1', 'localhost'].includes(location.hostname) && new URL('.', import.meta.url).pathname === '/') {
    const response = await fetch('./api/meals?date=' + encodeURIComponent(date), { signal });
    if (response.ok) return (await response.json()).meals;
    if (response.status !== 404) throw new Error('Local API request failed');
  }
  return fetchNeisMeals(date, { signal });
}

async function search() {
  if (!form.reportValidity()) return;
  const date = dateInput.value;
  activeRequest?.abort();
  const request = new AbortController();
  activeRequest = request;

  heading.textContent = koreanDate.format(new Date(date + 'T12:00:00+09:00'));
  meals.replaceChildren();
  status.removeAttribute('data-error');
  status.textContent = '나이스에서 급식 식단을 불러오는 중입니다…';

  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(8000)]);
    const results = await loadMeals(date, signal);
    if (request !== activeRequest) return;
    status.textContent = results.length ? '' : '이 날짜에 등록된 급식이 없습니다.';
    meals.append(...results.map(renderMeal));
  } catch {
    if (request !== activeRequest || request.signal.aborted) return;
    status.setAttribute('data-error', '');
    status.textContent = '나이스에 연결하지 못했습니다. 잠시 후 다시 조회해 주세요.';
  }
}

function stepDay(offset) {
  if (!dateInput.value) dateInput.value = isoDate.format(new Date());
  dateInput.stepUp(offset);
  search();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  search();
});
document.querySelector('#previous').addEventListener('click', () => stepDay(-1));
document.querySelector('#next').addEventListener('click', () => stepDay(1));
document.querySelector('#today').addEventListener('click', () => {
  dateInput.value = isoDate.format(new Date());
  search();
});
dateInput.value = isoDate.format(new Date());
search();
