'use strict';

/* =============================================
   STATE
   ============================================= */
const today = new Date();
today.setHours(0, 0, 0, 0);

let currentYear = today.getFullYear();
let currentMonth = today.getMonth(); // 0-indexed
let selectedDate = null; // Date object or null

/* =============================================
   DOM REFS
   ============================================= */
const monthTitle    = document.getElementById('monthTitle');
const calDays       = document.getElementById('calDays');
const prevMonthBtn  = document.getElementById('prevMonth');
const nextMonthBtn  = document.getElementById('nextMonth');
const selectedLabel = document.getElementById('selectedDateLabel');
const todoStats     = document.getElementById('todoStats');
const todoList      = document.getElementById('todoList');
const emptyState    = document.getElementById('emptyState');
const addForm       = document.getElementById('addForm');
const addInput      = document.getElementById('addInput');

/* =============================================
   LOCALSTORAGE HELPERS
   ============================================= */
function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `todos-${y}-${m}-${d}`;
}

function loadTodos(date) {
  try {
    return JSON.parse(localStorage.getItem(dateKey(date))) || [];
  } catch {
    return [];
  }
}

function saveTodos(date, todos) {
  localStorage.setItem(dateKey(date), JSON.stringify(todos));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

/* =============================================
   CALENDAR RENDERING
   ============================================= */
const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

function renderCalendar() {
  monthTitle.textContent = `${MONTH_NAMES[currentMonth]} ${currentYear}`;

  const firstDay = new Date(currentYear, currentMonth, 1);
  const lastDay  = new Date(currentYear, currentMonth + 1, 0);

  // Fill leading days from previous month
  const startDow = firstDay.getDay(); // 0=Sun
  const prevLastDay = new Date(currentYear, currentMonth, 0);

  const cells = [];

  for (let i = startDow - 1; i >= 0; i--) {
    const d = new Date(currentYear, currentMonth - 1, prevLastDay.getDate() - i);
    cells.push({ date: d, otherMonth: true });
  }

  for (let d = 1; d <= lastDay.getDate(); d++) {
    cells.push({ date: new Date(currentYear, currentMonth, d), otherMonth: false });
  }

  // Fill trailing days
  const remaining = 7 - (cells.length % 7);
  if (remaining < 7) {
    for (let d = 1; d <= remaining; d++) {
      cells.push({ date: new Date(currentYear, currentMonth + 1, d), otherMonth: true });
    }
  }

  calDays.innerHTML = '';

  cells.forEach(({ date, otherMonth }) => {
    const cell = document.createElement('div');
    cell.className = 'cal-day';

    const isToday = date.getTime() === today.getTime();
    const isSelected = selectedDate && date.getTime() === selectedDate.getTime();

    if (otherMonth) cell.classList.add('other-month');
    if (isToday) cell.classList.add('today');
    if (isSelected) cell.classList.add('selected');

    const numEl = document.createElement('span');
    numEl.className = 'day-num';
    numEl.textContent = date.getDate();
    cell.appendChild(numEl);

    // Dot indicators for todos
    if (!otherMonth) {
      const todos = loadTodos(date);
      if (todos.length > 0) {
        const dotRow = document.createElement('div');
        dotRow.className = 'dot-row';
        const maxDots = Math.min(todos.length, 3);
        for (let i = 0; i < maxDots; i++) {
          const dot = document.createElement('span');
          dot.className = 'dot' + (todos[i].done ? ' done' : '');
          dotRow.appendChild(dot);
        }
        cell.appendChild(dotRow);
      }
    }

    cell.addEventListener('click', () => {
      if (otherMonth) {
        // Navigate to that month
        currentYear = date.getFullYear();
        currentMonth = date.getMonth();
      }
      selectedDate = date;
      renderCalendar();
      renderTodos();
    });

    calDays.appendChild(cell);
  });
}

/* =============================================
   TODO PANEL RENDERING
   ============================================= */
const PRIORITY_CLASS = { '높음': 'high', '보통': 'mid', '낮음': 'low' };

function formatDateLabel(date) {
  const days = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
  const isToday = date.getTime() === today.getTime();
  const dayStr = days[date.getDay()];
  const label = `${date.getFullYear()}. ${String(date.getMonth() + 1).padStart(2,'0')}. ${String(date.getDate()).padStart(2,'0')} — ${dayStr}`;
  return isToday ? label + '  ·  TODAY' : label;
}

function renderTodos() {
  if (!selectedDate) {
    selectedLabel.textContent = '날짜를 선택하세요';
    todoStats.textContent = '';
    todoList.innerHTML = '';
    todoList.appendChild(emptyState);
    emptyState.style.display = '';
    return;
  }

  const todos = loadTodos(selectedDate);
  const doneCount = todos.filter(t => t.done).length;

  selectedLabel.textContent = formatDateLabel(selectedDate);
  todoStats.textContent = todos.length
    ? `${doneCount} / ${todos.length} 완료`
    : '';

  todoList.innerHTML = '';

  if (todos.length === 0) {
    emptyState.querySelector('span').textContent = '할일이 없습니다. 아래에서 추가하세요.';
    todoList.appendChild(emptyState);
    emptyState.style.display = '';
    return;
  }

  emptyState.style.display = 'none';

  todos.forEach((todo) => {
    const li = document.createElement('li');
    li.className = 'todo-item' + (todo.done ? ' done' : '');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-check';
    checkbox.checked = todo.done;
    checkbox.addEventListener('change', () => toggleTodo(todo.id));

    const body = document.createElement('div');
    body.className = 'todo-body';

    const title = document.createElement('div');
    title.className = 'todo-title';
    title.textContent = todo.title;

    const badge = document.createElement('span');
    badge.className = `priority-badge ${PRIORITY_CLASS[todo.priority] || 'mid'}`;
    badge.textContent = todo.priority;

    body.appendChild(title);
    body.appendChild(badge);

    const delBtn = document.createElement('button');
    delBtn.className = 'todo-delete';
    delBtn.innerHTML = '&times;';
    delBtn.setAttribute('aria-label', '삭제');
    delBtn.addEventListener('click', () => deleteTodo(todo.id));

    li.appendChild(checkbox);
    li.appendChild(body);
    li.appendChild(delBtn);
    todoList.appendChild(li);
  });
}

/* =============================================
   TODO ACTIONS
   ============================================= */
function toggleTodo(id) {
  const todos = loadTodos(selectedDate);
  const todo = todos.find(t => t.id === id);
  if (todo) {
    todo.done = !todo.done;
    saveTodos(selectedDate, todos);
    renderTodos();
    renderCalendar();
  }
}

function deleteTodo(id) {
  const todos = loadTodos(selectedDate).filter(t => t.id !== id);
  saveTodos(selectedDate, todos);
  renderTodos();
  renderCalendar();
}

function addTodo(title, priority) {
  const todos = loadTodos(selectedDate);
  todos.push({ id: uid(), title: title.trim(), priority, done: false });
  saveTodos(selectedDate, todos);
  renderTodos();
  renderCalendar();
}

/* =============================================
   FORM SUBMIT
   ============================================= */
addForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!selectedDate) {
    addInput.setAttribute('placeholder', '먼저 날짜를 선택하세요');
    addInput.focus();
    return;
  }
  const title = addInput.value.trim();
  if (!title) return;

  const priorityInput = addForm.querySelector('input[name="priority"]:checked');
  const priority = priorityInput ? priorityInput.value : '보통';

  addTodo(title, priority);
  addInput.value = '';
  addInput.focus();
});

/* =============================================
   NAVIGATION
   ============================================= */
prevMonthBtn.addEventListener('click', () => {
  currentMonth--;
  if (currentMonth < 0) { currentMonth = 11; currentYear--; }
  renderCalendar();
});

nextMonthBtn.addEventListener('click', () => {
  currentMonth++;
  if (currentMonth > 11) { currentMonth = 0; currentYear++; }
  renderCalendar();
});

/* =============================================
   TOPBAR CLOCK
   ============================================= */
const topbarClock = document.getElementById('topbarClock');

const WEEKDAY_KO = ['일','월','화','수','목','금','토'];

function updateClock() {
  const now = new Date();
  const yy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const dow = WEEKDAY_KO[now.getDay()];
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  topbarClock.innerHTML =
    `${yy}.${mm}.${dd} (${dow})<span class="clock-time">${hh}:${min}:${ss}</span>`;
}

updateClock();
setInterval(updateClock, 1000);

/* =============================================
   INIT
   ============================================= */
selectedDate = new Date(today);
renderCalendar();
renderTodos();
