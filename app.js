'use strict';
const one = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const menu = one('.burger');
const mast = one('.mast');
const header = one('.header');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  header.classList.toggle('open', open);
  if(open)mast.classList.remove('is-hidden');
}
menu.addEventListener('click', event => {
  const open = !header.classList.contains('open');
  setMenu(open);
  if (open && event.detail === 0) one('#menu a').focus();
});
document.addEventListener('click', event => {
  if (header.classList.contains('open') && !menu.contains(event.target)) setMenu(false);
  // При переходе вниз шапка скроется. На время перехода убираем её отступ,
  // чтобы над выбранным разделом не оставался фрагмент предыдущего.
  const link=event.target.closest('a[href^="#"]');
  const target=link && document.getElementById(link.hash.slice(1));
  if (target && target.getBoundingClientRect().top>mast.offsetHeight) {
    document.documentElement.style.scrollPaddingTop='0px';
    requestAnimationFrame(()=>document.documentElement.style.removeProperty('scroll-padding-top'));
  }
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});
matchMedia('(max-width: 900px)').addEventListener('change', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
const film = one('#film');
const clips = all('[data-clip]');
function stopMedia() {
  for (const media of all('audio,video',film)) {
    media.pause();
    if (media.currentTime) media.currentTime = 0;
  }
}
function selectMovie(id) {
  stopMedia();
  for (const button of all('[data-movie]')) {
    button.setAttribute('aria-pressed',String(button.dataset.movie === id));
  }
  clips.forEach(clip => { clip.hidden = clip.dataset.clip !== id });
  film.scrollTop = 0;
  const clip=one('.clip:not([hidden])');
  const voice=one('audio',clip);
  if(voice)voice.preload='metadata';
  one('video',clip).play().catch(() => { /* Остаются штатные кнопки плеера. */ });
}
all('[data-film]').forEach(button => button.addEventListener('click', () => {
  film.showModal();
  selectMovie(button.dataset.film || 'radar');
}));
all('[data-movie]').forEach(button => button.addEventListener('click', () => selectMovie(button.dataset.movie)));
// Голос и готовый ролик должны звучать по очереди.
for (const clip of clips) {
  const sources = all('audio,video',clip);
  sources.forEach(media => media.addEventListener('play', () => {
    if (clip.hidden || !film.open) return media.pause();
    sources.forEach(other => { if (other !== media) other.pause() });
  }));
}
all('dialog').forEach(modal=>{
  one('[data-close]',modal).addEventListener('click',()=>modal.close());
  modal.addEventListener('click',event=>{
    if(event.target !== modal) return;
    const rect=modal.getBoundingClientRect();
    if(event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) modal.close();
  });
});
film.addEventListener('close',stopMedia);
const bars = one('.soundtrack');
for(let i=0;i<94;i++){
  const bar=document.createElement('i');
  bar.style.height=(3+Math.abs(Math.sin(.44*i)*Math.cos(.13*i+.5)*Math.sin(i*.77+2))*69)+'%';
  bar.style.setProperty('--beat', ((i * 13) % 29) * 31 + 'ms');
  bars.append(bar);
}

// Примеры используют только вымышленные значения. Все расчёты остаются в браузере.
const formatter = new Intl.NumberFormat('ru-RU');
const rub = value => formatter.format(value).replaceAll(' ', '\u00a0')+'\u00a0₽';
const diff = value => value ? (value>0?'+':'−')+rub(Math.abs(value)) : 'Без изменений';
const scenes = {
  prices: {
    title: 'Прайсы поставщика',
    parameter: 'Новая цена КТ-14', start: 1150, step: 50, min: 800, max: 1400, format: rub,
    link: 'Обсудить сверку прайсов',
    draft: 'Даниил, здравствуйте! Хочу автоматизировать сверку прайсов поставщиков. С чего лучше начать?',
    calculate(price) {
      const change = price-1000;
      return [
        {
          columns:['Артикул','Было','Стало'],
          rows:[['КТ-14',rub(1000),rub(price)],['РТ-08',rub(460),rub(460)],['ВА-12',rub(790),'Нет в файле']],
          title:'Два прайса за разные даты',
          text:'Сотрудник выгружает старый и новый файлы. Строки в них могут идти в разном порядке.'
        },{
          columns:['Артикул','Совпадение','Разница'],
          rows:[['КТ-14','Есть',diff(change)],['РТ-08','Есть',diff(0)],['ВА-12','Не найден','Проверить']],
          title:'Сверка по артикулу',
          text:'Сравниваем цены только у совпавших позиций. Если товара нет во втором файле, сохраняем прежнюю цену.'
        },{
          columns:['Артикул','Изменение','Действие'],
          rows:[['КТ-14',diff(change),change?'Согласовать':'Оставить'],['РТ-08',diff(0),'Оставить'],['ВА-12','Нет цены','Проверить']],
          title:change?'Цена КТ-14 '+(change>0?'выросла':'снизилась')+' на '+rub(Math.abs(change)):'У совпавших товаров цены прежние',
          text:'Менеджер получает список изменений и отдельно проверяет ВА-12. Публикация цен остаётся за ним.'
        }
      ];
    }
  },
  leads: {
    title:'Заявки с сайта',
    parameter:'Отправок формы', start:8, step:1, min:2, max:25,
    link:'Обсудить подключение CRM',
    draft:'Даниил, здравствуйте! Хочу передавать заявки с сайта в CRM и проверять повторы.',
    calculate(total) {
      const unique=total-1;
      return [
        {
          columns:['Источник','Заявок','Куда'],
          rows:[['Заказ',total-2,'Продажи'],['Консультация',1,'Продажи'],['Повтор',1,'Продажи']],
          title:'Формы за рабочий день',
          text:'Посетитель дважды отправил один и тот же запрос. В этом примере одна из заявок повторная.'
        },{
          columns:['Проверка','Найдено','Решение'],
          rows:[['Без телефона',0,'Уточнить'],['Повтор',1,'Объединить'],['Новые',unique,'Создать']],
          title:'Один запрос пришёл дважды',
          text:'Сверяем телефон и содержание запроса. Для повторной отправки обновляем историю обращения.'
        },{
          columns:['В CRM','Количество','Статус'],
          rows:[['Новые заявки',unique,'Созданы'],['Повтор',1,'Связан'],['Сбои',0,'Нет']],
          title:'Новых заявок в CRM — '+unique,
          text:'Менеджер видит контакты и историю запроса. Если передача сорвётся, ответственный получит уведомление.'
        }
      ];
    }
  },
  stock: {
    title:'Запасы на маркетплейсе',
    parameter:'Дней до поставки', start:6, step:1, min:1, max:12,
    link:'Обсудить контроль остатков',
    draft:'Даниил, здравствуйте! Хочу заранее видеть, каких товаров не хватит до следующей поставки.',
    calculate(days) {
      const sizes=[['M',7,2],['L',10,1],['XL',3,1]];
      const demand=sizes.map(([size,left,rate])=>[size,left,days*rate]);
      const need=demand.map(([size,left,sold])=>[size,left,Math.max(0,sold-left)]);
      const total=need.reduce((sum,row)=>sum+row[2],0);
      return [
        {
          columns:['Размер','Остаток','Продаж в день'],rows:sizes,
          title:'Остатки и средние продажи',
          text:'Берём выгрузку одного товара в трёх размерах. Меняйте срок поставки, чтобы сравнить прогнозы.'
        },{
          columns:['Размер','В наличии','Спрос'],rows:demand,
          title:'Спрос до следующей поставки',
          text:'Умножаем среднее число продаж в день на срок поставки. Это прогноз при сохранении текущего спроса.'
        },{
          columns:['Размер','На складе','Довезти'],total,
          rows:need.map(([size,left,amount])=>[size,left,amount+' шт.']),
          title:total?'К пополнению — '+total+' шт.':'Запасов хватит до поставки',
          text:'Владелец видит потребность по каждому размеру и сам решает, сколько товара отправить на склад.'
        }
      ];
    }
  },
  trips: {
    title:'Расходы по рейсам',
    parameter:'Топливо за рейс №1', start:12000, step:1000, min:6000, max:28000, format:rub,
    link:'Обсудить отчёт по рейсам',
    draft:'Даниил, здравствуйте! Хочу свести доходы и расходы по рейсам в один отчёт.',
    calculate(fuel) {
      const costs = [fuel+6500,18000,14000];
      const income = [31000,22000,18500];
      const profit = income.map((v,i)=>v-costs[i]);
      const rows=(a,b)=>a.map((v,i)=>['№'+(i+1),rub(v),rub(b[i])]);
      return [
        {
          columns:['Рейс','Выручка','Топливо'],rows:rows(income,[fuel,11000,9500]),
          title:'Реестр рейсов и чеки',
          text:'Берём выручку из реестра, траты на топливо из чеков. У каждого рейса есть номер для сверки.'
        },{
          columns:['Рейс','Прочие траты','Все расходы'],rows:rows([6500,7000,4500],costs),
          title:'Расходы по каждому рейсу',
          text:'К топливу добавляем оплату дорог и работу водителей. Постоянные расходы компании в пример не входят.'
        },{
          columns:['Рейс','Расходы','Остаток'], rows:rows(costs,profit),
          title:'После расходов осталось '+rub(profit.reduce((sum,v)=>sum+v,0)),
          text:profit[0]<0?'В первом рейсе расходы превысили выручку. Руководитель видит, по какому рейсу проверить затраты.':'Руководитель видит разницу между выручкой и прямыми расходами по каждому рейсу.'
        }
      ];
    }
  },
  quote: {
    title:'Предложение клиенту',
    parameter:'Скидка на товары', start:5, step:1, min:0, max:20, format:v=>v+' %',
    link:'Обсудить подготовку КП',
    draft:'Даниил, здравствуйте! Хочу собирать коммерческие предложения по нашему шаблону.',
    calculate(percent) {
      const goods=[['Светильник',4,2500],['Лампа',8,350],['Выключатель',2,600]];
      const base=goods.reduce((sum,[,n,p])=>sum+n*p,0);
      const discount=base*percent/100;
      return [
        {
          columns:['Товар','Количество','Цена'],rows:goods.map(([item,n,p])=>[item,n,rub(p)]),
          title:'Заявка на три позиции',
          text:'Менеджер выбирает товары и количество. Цены подставляются из согласованного прайса.'
        },{
          columns:['Товар','Сумма','Со скидкой'],rows:goods.map(([item,n,p])=>[item,rub(n*p),rub(n*p*(100-percent)/100)]),
          title:'Пересчёт по каждой позиции',
          text:'Скидку задаёт менеджер. Поменяйте процент и посмотрите, как изменятся суммы по строкам.'
        },{
          columns:['Расчёт','Условие','Сумма'],
          rows:[['Товары','3 позиции',rub(base)],['Скидка',percent+' %',rub(discount)],['К оплате','Итого',rub(base-discount)]],
          title:'Предложение на '+rub(base-discount),
          text:'Товары, цены и итог попадают в шаблон. Менеджер проверяет скидку и сам отправляет документ клиенту.'
        }
      ];
    }
  }
};
const choices = all('[data-scene]');
const optionButtons = all('#options button');
const changes = all('[data-change]');
const preview = one('#preview');
const result = one('#result');
let scene, value, stage;

function node(tag,text) {
  const part=document.createElement(tag);
  part.textContent=text;
  return part;
}
function makeTable({columns,rows},label) {
  const table=document.createElement('table');
  table.setAttribute('aria-label',label);
  const head=table.createTHead().insertRow();
  for(const name of columns) {
    const cell=node('th',name);
    cell.scope='col';
    head.append(cell);
  }
  const body=table.createTBody();
  for(const cells of rows) {
    const row=body.insertRow();
    cells.forEach(item=>{
      const td=row.insertCell();
      td.textContent=item;
      if(item==='Проверить'||String(item).startsWith('-'))td.className='flag';
    });
  }
  return table;
}
function drawStep(index, animated=true) {
  stage=index;
  optionButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  changes.forEach(b=>{
    const next=value+Number(b.dataset.change)*scene.step;
    b.disabled=next<scene.min || next>scene.max;
  });
  one('#parameter-value').textContent=scene.format ? scene.format(value) : value;
  const {columns,rows,title,text}=scene.calculate(value)[index];
  const table=makeTable({columns,rows},scene.title+'. '+optionButtons[index].textContent);
  preview.classList.toggle('enter',animated);
  result.classList.toggle('enter',animated);
  preview.replaceChildren(table);
  result.replaceChildren(node('strong',title),node('p',text));
}
function chooseScene(id) {
  scene=scenes[id];
  value=scene.start;
  choices.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.scene===id)));
  one('#demo-type').textContent=scene.title;
  one('#parameter-label').textContent=scene.parameter;
  one('.scene-link span').textContent=scene.link;
  // Ссылка открывает черновик. В него не попадают введённые посетителем числа.
  one('.scene-link').href=one('.actions a').href+'?text='+encodeURIComponent(scene.draft);
  drawStep(2);
}
changes.forEach(b=>b.addEventListener('click',()=>{
  value=Math.max(scene.min,Math.min(scene.max,value+Number(b.dataset.change)*scene.step));
  drawStep(stage,false);
}));
choices.forEach(b=>b.addEventListener('click',()=>{
  chooseScene(b.dataset.scene);
  if(matchMedia('(max-width:760px)').matches)one('#demo').scrollIntoView({block:'nearest'});
}));
optionButtons.forEach((b,i)=>b.addEventListener('click',()=>drawStep(i)));
one('#reset').addEventListener('click',()=>{
  value=scene.start;
  drawStep(0);
});
chooseScene('prices');

// Тексты и примеры хранятся рядом в шаблонах. В диалоге всегда один проект.
const caseView = one('#case-view');
const caseBody = one('#case-body');
const caseButtons = all('[data-case]');
let currentCase = 0;

function selectStage(active) {
  all('[data-stage]',caseBody).forEach((button,index)=>{
    button.setAttribute('aria-pressed',String(index === active));
  });
  all('[data-panel]',caseBody).forEach((panel,index)=>{
    panel.hidden = index !== active;
  });
  one('audio',caseBody)?.pause();
}

// В демонстрации есть и запрос без подходящего правила. У него нет ссылки на пункт.
function setupKnowledge() {
  const rate = one('#case-rate');
  const rules = all('[data-limit]',caseBody);
  const documents = rules.map(rule=>rule.textContent);
  const outcomes = [
    ['Менеджер сам согласует скидку 8%. В ответе есть ссылка на пункт, по которому можно проверить решение.',
      'Да, вы можете согласовать такую скидку самостоятельно. Ваш лимит — 10% включительно.'],
    ['Скидку 12% утверждает руководитель отдела. Менеджер знает, кому написать и что приложить к запросу.',
      'Нужно согласование руководителя отдела продаж. Отправьте ему номер заказа, сумму и причину скидки.'],
    ['В регламенте нет правила для 18%. Помощник отмечает пробел в инструкции. Решение принимает человек.',
      'Такой скидки в регламенте нет. Уточните условия у руководителя, прежде чем обещать её клиенту.']
  ];
  function update() {
    const index = rules.findIndex(rule=>Number(rate.value)<=Number(rule.dataset.limit));
    const [summary,answer] = outcomes[index < 0 ? 2 : index];
    one('#case-result').textContent = summary;
    one('#rate-question').textContent = 'Могу сам дать клиенту скидку '+rate.value+'%?';
    one('#rate-answer').textContent = answer;
    one('#rule-source').textContent = index < 0 ? 'Условие не найдено' : 'Регламент продаж · п. 4.'+(index+1);
    rules.forEach((rule,i)=>{
      rule.replaceChildren(i === index ? node('mark',documents[i]) : documents[i]);
    });
  }
  rate.addEventListener('change',update);
  update();
}

function setupDeal() {
  const code = one('#case-code');
  const withoutNumber = {
    'case-result':'В сообщении нет номера заявки. Заказ остаётся без изменений, менеджер получает задачу уточнить номер.',
    'order-note':'Добавьте ещё 5 таких же в переговорную.',
    'order-change':'Проверить',
    'order-total':'20 шт.',
    'order-task':'Проверить номер заявки у клиента до пересчёта.'
  };
  const fields = Object.entries(withoutNumber).map(([id,fallback])=>{
    const el = document.getElementById(id);
    return {el,original:el.textContent,fallback};
  });
  code.addEventListener('change',()=>{
    for (const {el,original,fallback} of fields) {
      el.textContent = code.checked ? original : fallback;
    }
  });
}

// Калькулятор и подробный разбор используют одни остатки и формулу прогноза.
function setupStock() {
  const slider = one('#case-days');
  const story = scenes.stock;
  slider.min = story.min;
  slider.max = story.max;
  slider.value = story.start;
  const initialResult = one('#case-result').textContent;
  const [inventory] = story.calculate(story.start);
  one('#stock-input').append(makeTable(inventory,'Запасы и продажи'));
  function update() {
    const days = Number(slider.value);
    const plan = story.calculate(days)[2];
    one('#case-days-value').value = days;
    one('#stock-plan').replaceChildren(makeTable(plan,'Сколько довезти по размерам'));
    const total = plan.total;
    one('#stock-total').textContent = 'Всего довезти — '+total+' шт.';
    if (days === story.start) {
      one('#case-result').textContent = initialResult;
      return;
    }
    one('#case-result').textContent = total
      ? 'При текущем спросе до поставки не хватит '+total+' шт. В плане пополнения видно, каких размеров и сколько довезти.'
      : 'При текущем спросе запасов всех трёх размеров хватит до поставки. Довозить футболки не нужно.';
  }
  slider.addEventListener('input',()=>{
    selectStage(1);
    update();
  });
  update();
}
function showCase(index) {
  currentCase = (index+caseButtons.length)%caseButtons.length;
  const button = caseButtons[currentCase];
  const id = button.dataset.case;
  const template = one('#case-'+id);
  one('audio',caseBody)?.pause();
  caseBody.replaceChildren(template.content.cloneNode(true));
  one('#case-title').textContent = one('h3',button.closest('article')).textContent;
  one('#case-number').textContent = String(currentCase+1).padStart(2,'0')+' / '+String(caseButtons.length).padStart(2,'0');
  const draft = 'Даниил, здравствуйте! Хочу обсудить '+template.dataset.topic+'.';
  one('.case-contact',caseView).href = one('.actions a').href+'?text='+encodeURIComponent(draft);
  all('[data-stage]',caseBody).forEach((item,i)=>item.addEventListener('click',()=>selectStage(i)));
  if (id === 'knowledge') setupKnowledge();
  if (id === 'crm') setupDeal();
  if (id === 'stock') setupStock();
  if (id === 'reelcraft') {
    one('audio',caseBody).src = one('[data-clip="lesson"] audio').src;
    one('[data-watch]',caseBody).addEventListener('click',()=>one('.compare').click());
  }
  if (!caseView.open) caseView.showModal();
  caseView.scrollTop = 0;
}
caseButtons.forEach((button,i)=>button.addEventListener('click',()=>showCase(i)));
one('[data-prev-case]').addEventListener('click',()=>showCase(currentCase-1));
one('[data-next-case]').addEventListener('click',()=>showCase(currentCase+1));
caseView.addEventListener('close',()=>one('audio',caseBody)?.pause());


// Линии рисуются только при появлении страницы, движении курсора и прокрутке.
const shell=one('.hero-shell');
const threads=Array.from({length:34},()=>{
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  one('.tide g').append(path);
  return path;
});
function drawTide(t, x, y) {
  const horizontal=x*48, vertical=y*68;
  threads.forEach((path,i)=>{
    const u=i/(threads.length-1);
    const bend=Math.sin(t+u*2.7)*44;
    const crest=Math.cos(t*.8-u*1.6)*44;
    const mid=344+86*u+horizontal;
    const dip=340+48*u+vertical+bend;
    const start=620+u*184;
    const peak=58+u*180+crest+vertical*.7;
    path.setAttribute('d',
      'M -24 '+start+' C 95 '+(440+u*210)+' '+(mid-89)+' '+(615+u*40)+' '+mid+' '+dip+
      ' C '+(mid+88)+' '+(dip-285)+' '+(416+horizontal+u*104)+' '+(peak-144)+' 660 '+peak+
      ' S '+(894+horizontal)+' '+(521-170*u+bend)+' 1060 '+(-56+u*267+crest));
  });
}
let targetX=0,targetY=0,pointerX=0,pointerY=0,phase=0;
let lastFrame=0, nextFrame=0, until=0;
let heroVisible=true;
function tideFrame(now) {
  nextFrame=0;
  if(reduced.matches || !heroVisible || document.hidden) return;
  const delta=Math.min(48,Math.max(0,now-lastFrame));
  lastFrame=now;
  phase+=delta*.0012*Math.min(1,Math.max(0,(until-now)/600));
  const ease=1-Math.exp(-delta/145);
  pointerX+=(targetX-pointerX)*ease;
  pointerY+=(targetY-pointerY)*ease;
  drawTide(phase,pointerX,pointerY);
  if(now<until)nextFrame=requestAnimationFrame(tideFrame);
}
function moveTide(duration) {
  if(reduced.matches || !heroVisible || document.hidden) return;
  until=Math.max(until,performance.now()+duration);
  if(!nextFrame)nextFrame=requestAnimationFrame(tideFrame);
}
shell.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||reduced.matches)return;
  const box=shell.getBoundingClientRect();
  targetX=(event.clientX-box.left)/box.width-.5;
  targetY=(event.clientY-box.top)/box.height-.5;
  moveTide(1150);
});
shell.addEventListener('pointerleave',()=>{
  targetX=targetY=0;
  moveTide(1200);
});
drawTide(0,0,0);
moveTide(4200);

// Мягко меняем форму волны только при выборе пункта. Количество сегментов
// одинаковое у всех кривых, поэтому браузер может интерполировать их контуры.
const waveGroup=one('.about-wave g');
const waveLines=Array.from({length:32},(_,i)=>{
  const path=document.createElementNS(waveGroup.namespaceURI,'path');
  path.setAttribute('pathLength','1');
  path.style.setProperty('--lag',i*10+'ms');
  path.setAttribute('opacity',.36+.56*i/31);
  waveGroup.append(path);
  return path;
});
function shapeWave(index) {
  const phase=index*1.35;
  waveLines.forEach((path,i)=>{
    const u=i/(waveLines.length-1);
    const x=310+80*Math.sin(phase+u*1.7)-115*u;
    const crest=70+58*Math.cos(phase+u*2.7);
    const dip=70-57*Math.cos(phase+u*2.4+.9);
    const start=75+38*Math.sin(phase+u*2.3);
    const end=69+33*Math.sin(phase+u*3.1);
    path.setAttribute('d',
      'M0 '+start+' C110 '+(start-60*u)+' '+(x-119)+' '+crest+' '+x+' '+crest+
      ' C'+(x+90)+' '+crest+' 402 '+dip+' 462 '+dip+' S552 '+end+' 600 '+end);
  });
}
shapeWave(0);

const reasonButtons=all('.reason button');
function expandReason(button,open,animate) {
  const panel=document.getElementById(button.getAttribute('aria-controls'));
  const startHeight=panel.getBoundingClientRect().height;
  // При быстром переключении продолжаем с текущей высоты, даже если текст ещё закрывался.
  panel.getAnimations().forEach(motion=>motion.cancel());
  button.setAttribute('aria-expanded',String(open));
  panel.inert=!open;
  // После переключения новый заголовок и текст должны остаться в поле зрения.
  const finish=()=>{
    panel.hidden=!open;
    if(open && animate)button.closest('.reason').scrollIntoView({block:'nearest'});
  };
  if(!animate || reduced.matches)return finish();
  panel.hidden=false;
  const endHeight=open ? panel.scrollHeight : 0;
  const motion=panel.animate([
    {height:startHeight+'px'},
    {height:endHeight+'px'}
  ],{duration:340,easing:'cubic-bezier(.2,.72,.24,1)',fill:'forwards'});
  motion.onfinish=()=>{
    // Сохраняем нулевую высоту до hidden, затем возвращаем естественную высоту для переноса строк.
    if(motion.playState!=='finished')return;
    finish();
    motion.cancel();
  };
}
reasonButtons.forEach((button,index)=>{
  button.disabled=false;
  expandReason(button,index===0,false);
  button.addEventListener('click',()=>{
    const active=one('.reason [aria-expanded=true]');
    if(active)expandReason(active,false,true);
    if(active!==button)expandReason(button,true,true);
    shapeWave(active===button ? -1 : index);
  });
});

// Без поддержки анимации весь текст и все кнопки доступны сразу.
const reveals=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue;
    const section=entry.target;
    section.classList.add('in-view');
    if(!reduced.matches) {
      section.animate([
        {opacity:.25,transform:'translateY(32px)'},
        {opacity:1,transform:'translateY(0)'}
      ],{duration:680,fill:'backwards',easing:'cubic-bezier(.2,.72,.24,1)'});
    }
    reveals.unobserve(section);
  }
},{threshold:.08});
all('.author,.about-wave,.principles h3,.reason,#solutions h2,.showroom,.heading,.feature,.paper,.process-intro,.contact-grid').forEach(el=>reveals.observe(el));

const progress=one('.read-progress');
const steps=one('.steps');
const markers=all('.steps li');
const navSections=all('nav a').map(link=>[link,one(link.hash)]);
const clamp=v=>Math.min(1,Math.max(0,v));
let lastScrollTop=0;
let scrollPending=false;
function onScroll() {
  scrollPending=false;
  const height=document.documentElement.scrollHeight-innerHeight;
  // При отскоке страницы на телефоне scrollY может выйти за границы документа.
  const top=Math.max(0,Math.min(scrollY,height));
  const pct=top/Math.max(1,height);
  const boxes=navSections.map(([,section])=>section.getBoundingClientRect());
  const rect=steps.getBoundingClientRect();
  const markerY=innerHeight*.63;
  const covered=markers.map(item=>item.getBoundingClientRect().top+22<=markerY);
  const heroBox=shell.getBoundingClientRect();
  heroVisible=heroBox.bottom>0 && heroBox.top<innerHeight;
  const sectionIndex=pct>.994?boxes.length-1:boxes.findIndex(b=>b.top<=innerHeight*.36 && b.bottom>innerHeight*.36);
  if(top!==lastScrollTop || top===0) {
    const hide=top>lastScrollTop && top>=mast.offsetHeight && !header.classList.contains('open');
    mast.classList.toggle('is-hidden',hide);
    lastScrollTop=top;
  }
  progress.style.setProperty('--progress',pct);
  navSections.forEach(([link],i)=>{
    if(i===sectionIndex)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  const position=clamp((markerY-rect.top-24)/Math.max(1,rect.height-24));
  steps.style.setProperty('--track',position);
  markers.forEach((item,i)=>item.classList.toggle('covered',covered[i] || reduced.matches));
  if(heroVisible)moveTide(900);
}
function scheduleScroll() {
  if(scrollPending)return;
  scrollPending=true;
  requestAnimationFrame(onScroll);
}
window.addEventListener('scroll',scheduleScroll,{passive:true});
window.addEventListener('resize',scheduleScroll);
reduced.addEventListener('change',()=>{
  if(reduced.matches)drawTide(0,0,0);
  scheduleScroll();
});
scheduleScroll();

