/* SpendWise v2 - readable JS with comments */
/* Features: add/edit/delete, favorites, recurring, budget, CSV import/export, demo data, charts, dark mode, modal, responsive UI */

// Storage keys
const KEY_EXP = 'sw2_exp_v1';
const KEY_FAV = 'sw2_fav_v1';
const KEY_RECUR = 'sw2_rec_v1';
const KEY_BUD = 'sw2_bud_v1';

// Load data or defaults
let expenses = JSON.parse(localStorage.getItem(KEY_EXP)) || [];
let favorites = JSON.parse(localStorage.getItem(KEY_FAV)) || [];
let recurring = JSON.parse(localStorage.getItem(KEY_RECUR)) || [];
let budget = JSON.parse(localStorage.getItem(KEY_BUD)) || null;

// Element refs
const txList = document.getElementById('txList');
const favoritesList = document.getElementById('favoritesList');
const recurringList = document.getElementById('recurringList');
const totalIncome = document.getElementById('totalIncome');
const totalExpenses = document.getElementById('totalExpenses');
const balance = document.getElementById('balance');
const budgetLeft = document.getElementById('budgetLeft');

const txForm = document.getElementById('txForm');
const txName = document.getElementById('txName');
const txAmount = document.getElementById('txAmount');
const txType = document.getElementById('txType');
const txCategory = document.getElementById('txCategory');
const txDate = document.getElementById('txDate');

const filterCategory = document.getElementById('filterCategory');
const searchTx = document.getElementById('searchTx');

const setBudgetBtn = document.getElementById('setBudget');
const monthlyBudget = document.getElementById('monthlyBudget');

const themeToggle = document.getElementById('themeToggle');
const modal = document.getElementById('modal');
const openAdd = document.getElementById('openAdd');
const closeModal = document.getElementById('closeModal');
const saveFav = document.getElementById('saveFav');
const loadDemo = document.getElementById('loadDemo');

let categoryChart=null, trendChart=null;

// Helpers
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,6); }
function saveAll(){ localStorage.setItem(KEY_EXP, JSON.stringify(expenses)); localStorage.setItem(KEY_FAV, JSON.stringify(favorites)); localStorage.setItem(KEY_RECUR, JSON.stringify(recurring)); localStorage.setItem(KEY_BUD, JSON.stringify(budget)); }

// Theme toggle with chart update
themeToggle.addEventListener('click', ()=>{
  document.documentElement.classList.toggle('dark');
  themeToggle.textContent = document.documentElement.classList.contains('dark') ? 'Light' : 'Dark';
  // Re-render charts for proper colors
  renderCharts();
});

// Modal handlers
openAdd.addEventListener('click', ()=>{ openModal('Add Transaction'); });
closeModal.addEventListener('click', ()=>{ closeModalFn(); });
modal.addEventListener('click', (e)=>{ if(e.target===modal) closeModalFn(); });

function openModal(title){
  document.getElementById('modalTitle').textContent = title;
  txForm.reset();
  modal.style.display = 'flex';
  // subtle entrance
  const panel = modal.querySelector('.modal-panel');
  panel.style.transform = 'translateY(-10px)';
  panel.style.opacity = '0';
  setTimeout(()=>{ panel.style.transform='translateY(0)'; panel.style.opacity='1'; }, 20);
}
function closeModalFn(){ modal.style.display='none'; }

// Add transaction
txForm.addEventListener('submit', e=>{
  e.preventDefault();
  const name = txName.value.trim();
  const amount = parseFloat(txAmount.value);
  const type = txType.value;
  const category = txCategory.value;
  const date = txDate.value || (new Date()).toISOString().slice(0,10);
  if(!name || !amount) return alert('Enter valid values');
  expenses.unshift({id:uid(), name, amount:Math.abs(amount), type, category, date});
  saveAll(); renderAll(); closeModalFn();
});

// Save favorite
saveFav.addEventListener('click', ()=>{
  const name = txName.value.trim();
  const amount = parseFloat(txAmount.value);
  const type = txType.value;
  const category = txCategory.value;
  if(!name || !amount) return alert('Enter values to save favorite');
  favorites.unshift({id:uid(), name, amount, type, category}); saveAll(); renderFavorites();
});

// Load demo (button in hero)
loadDemo.addEventListener('click', ()=>{ loadDemoData(); });

// Sample button
document.getElementById('addSample').addEventListener('click', ()=>{
  const sample = [
    {id:uid(), name:'Groceries', amount:45.30, type:'expense', category:'Food', date:'2025-08-10'},
    {id:uid(), name:'Salary', amount:2200, type:'income', category:'Others', date:'2025-08-01'},
    {id:uid(), name:'Netflix', amount:12.99, type:'expense', category:'Subscriptions', date:'2025-08-04'},
    {id:uid(), name:'Train', amount:8.5, type:'expense', category:'Travel', date:'2025-08-07'},
    {id:uid(), name:'New Shoes', amount:80, type:'expense', category:'Shopping', date:'2025-07-22'}
  ];
  expenses = sample.concat(expenses); saveAll(); renderAll();
});

// Export CSV
document.getElementById('exportCSV').addEventListener('click', ()=>{
  const rows=[['id','name','amount','type','category','date']];
  expenses.forEach(r=>rows.push([r.id,r.name,r.amount,r.type,r.category,r.date]));
  const csv = rows.map(r=>r.map(c=>('"'+String(c).replace(/"/g,'""')+'"')).join(',')).join('\n');
  const blob = new Blob([csv],{type:'text/csv'}); const url=URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download='spendwise-expenses.csv'; a.click(); URL.revokeObjectURL(url);
});

// Import CSV
document.getElementById('importCSVBtn').addEventListener('click', ()=> document.getElementById('importCSV').click());
document.getElementById('importCSV').addEventListener('change', e=>{
  const file = e.target.files[0]; if(!file) return; const reader = new FileReader();
  reader.onload = () => {
    const text = reader.result; const lines = text.split(/\r?\n/).filter(Boolean);
    const data = lines.slice(1).map(l=>{
      const cols = l.split(',');
      return {id:cols[0].replace(/"/g,''), name:cols[1].replace(/"/g,''), amount:parseFloat(cols[2]), type:cols[3].replace(/"/g,''), category:cols[4].replace(/"/g,''), date:cols[5].replace(/"/g,'')};
    });
    expenses = data.concat(expenses); saveAll(); renderAll();
  };
  reader.readAsText(file);
});

// Clear all
document.getElementById('clearAll').addEventListener('click', ()=>{
  if(!confirm('Clear ALL transactions?')) return;
  expenses = []; saveAll(); renderAll();
});

// Budget
document.getElementById('setBudget').addEventListener('click', ()=>{
  const v = parseFloat(monthlyBudget.value);
  if(isNaN(v)) return alert('Enter numeric budget');
  budget = {amount:v, setAt: new Date().toISOString()}; saveAll(); renderAll();
});
document.getElementById('clearBudget').addEventListener('click', ()=>{ budget=null; saveAll(); renderAll(); });

// Favorites click to autofill & open modal
function renderFavorites(){
  favoritesList.innerHTML = '';
  favorites.forEach(f=>{
    const li = document.createElement('li');
    li.textContent = `${f.name} - $${f.amount} [${f.category}]`;
    li.style.cursor='pointer';
    li.addEventListener('click', ()=>{ txName.value=f.name; txAmount.value=f.amount; txCategory.value=f.category; txType.value=f.type; openModal('Use Favorite'); });
    favoritesList.appendChild(li);
  });
}

// Recurring (display-only)
function renderRecurring(){
  recurringList.innerHTML = '';
  recurring.forEach(r=>{
    const li = document.createElement('li');
    li.textContent = `${r.name} - $${r.amount} [${r.category}]`;
    recurringList.appendChild(li);
  });
}

// Transactions render (table rows)
function renderTransactions(){
  const q = (searchTx.value || '').trim().toLowerCase();
  const catFilter = filterCategory.value;
  txList.innerHTML = '';
  expenses.forEach(e=>{
    if(catFilter!=='All' && e.category!==catFilter) return;
    if(q && !(e.name.toLowerCase().includes(q) || e.category.toLowerCase().includes(q))) return;
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${e.name}</td><td>${e.category}</td><td>${e.type}</td><td>${e.date}</td><td class="right">${e.type==='income'?'+':'-'}$${Number(e.amount).toFixed(2)}</td>
      <td class="right"><button class="btn small outline edit" data-id="${e.id}">Edit</button> <button class="btn small outline del" data-id="${e.id}">Delete</button></td>`;
    txList.appendChild(tr);
  });

  // attach actions
  document.querySelectorAll('.del').forEach(b=>b.addEventListener('click', ev=>{
    const id = ev.currentTarget.dataset.id; expenses = expenses.filter(x=>x.id!==id); saveAll(); renderAll();
  }));
  document.querySelectorAll('.edit').forEach(b=>b.addEventListener('click', ev=>{
    const id = ev.currentTarget.dataset.id; const ex = expenses.find(x=>x.id===id);
    if(!ex) return;
    txName.value = ex.name; txAmount.value = ex.amount; txType.value = ex.type; txCategory.value = ex.category; txDate.value = ex.date;
    expenses = expenses.filter(x=>x.id!==id); saveAll(); renderAll(); openModal('Edit Transaction');
  }));
}

// Charts
function renderCharts(){
  // prepare data
  const byCat = {}; const trend = {};
  expenses.forEach(e=>{
    if(e.type==='expense'){
      byCat[e.category] = (byCat[e.category]||0) + Number(e.amount);
      trend[e.date] = (trend[e.date]||0) + Number(e.amount);
    }
  });

  // category chart
  const ctxC = document.getElementById('categoryChart').getContext('2d');
  if(categoryChart) categoryChart.destroy();
  categoryChart = new Chart(ctxC, {
    type:'bar',
    data:{ labels: Object.keys(byCat), datasets:[{label:'Expenses', data:Object.values(byCat), backgroundColor: document.documentElement.classList.contains('dark') ? '#a69cff' : '#6c1eff'}] },
    options:{responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}}
  });

  // trend chart
  const ctxT = document.getElementById('trendChart').getContext('2d');
  if(trendChart) trendChart.destroy();
  const dates = Object.keys(trend).sort();
  trendChart = new Chart(ctxT, {
    type:'line',
    data:{ labels: dates, datasets:[{label:'Daily Expenses', data:dates.map(d=>trend[d]||0), borderColor: document.documentElement.classList.contains('dark') ? '#ff9f9f' : '#e74c3c', fill:false}] },
    options:{responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}}
  });
}

// Overview numbers
function renderOverview(){
  const income = expenses.filter(e=>e.type==='income').reduce((s,e)=>s+Number(e.amount),0);
  const expense = expenses.filter(e=>e.type==='expense').reduce((s,e)=>s+Number(e.amount),0);
  totalIncome.textContent = `$${income.toFixed(2)}`;
  totalExpenses.textContent = `$${expense.toFixed(2)}`;
  balance.textContent = `$${(income-expense).toFixed(2)}`;
  if(budget){ const left = budget.amount - expense; budgetLeft.textContent = `$${left.toFixed(2)}`; } else budgetLeft.textContent = 'No budget';
}

// Demo data
function loadDemoData(){
  const demo = [
    {id:uid(), name:'Salary', amount:2500, type:'income', category:'Others', date:'2025-08-01'},
    {id:uid(), name:'Groceries', amount:90.45, type:'expense', category:'Food', date:'2025-08-02'},
    {id:uid(), name:'Coffee', amount:4.5, type:'expense', category:'Food', date:'2025-08-03'},
    {id:uid(), name:'Utilities', amount:120.2, type:'expense', category:'Bills', date:'2025-08-05'},
    {id:uid(), name:'Bus', amount:2.75, type:'expense', category:'Travel', date:'2025-08-05'},
    {id:uid(), name:'Shoes', amount:75, type:'expense', category:'Shopping', date:'2025-07-22'},
    {id:uid(), name:'Netflix', amount:12.99, type:'expense', category:'Subscriptions', date:'2025-07-18'},
    {id:uid(), name:'Freelance', amount:500, type:'income', category:'Others', date:'2025-07-10'}
  ];
  expenses = demo.concat(expenses); saveAll(); renderAll();
}

// Contact form behavior (frontend demo)
document.getElementById('contactForm').addEventListener('submit', e=>{
  e.preventDefault(); alert('Thank you — message captured locally (demo).'); e.target.reset();
});

// Search/filter listeners
searchTx.addEventListener('input', renderTransactions);
filterCategory.addEventListener('change', renderTransactions);

// init render
function renderAll(){ renderTransactions(); renderFavorites(); renderRecurring(); renderCharts(); renderOverview(); }
renderAll();
