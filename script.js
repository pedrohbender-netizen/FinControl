// Chave para guardar no navegador (LocalStorage)
const STORAGE_KEY = 'financas_transacoes';

// Variável para controlar se estamos a editar uma transação
let editingId = null;

function getTxStatus(tx) {
  if (!tx || !tx.status) return 'pago';
  if (tx.status === 'pendente' || tx.status === 'registro') return tx.status;
  return 'pago';
}

// Estado da aplicação
let transactions = (JSON.parse(localStorage.getItem(STORAGE_KEY)) || []).map(tx => ({
  ...tx,
  status: getTxStatus(tx),
}));
let chartInstance = null;

// Elementos do DOM
const btnThemeToggle = document.getElementById('btn-theme-toggle');
const btnCancelEdit = document.getElementById('btn-cancel-edit');
const form = document.getElementById('finance-form');
const descriptionInput = document.getElementById('description');
const amountInput = document.getElementById('amount');
const typeInput = document.getElementById('type');
const categoryInput = document.getElementById('category');
const dayInput = document.getElementById('day');
const monthInput = document.getElementById('month');
const yearInput = document.getElementById('year');
const statusInput = document.getElementById('status');

const totalEntradasEl = document.getElementById('total-entradas');
const totalSaidasEl = document.getElementById('total-saidas');
const totalSaldoEl = document.getElementById('total-saldo');

const progressBarFill = document.getElementById('progress-bar-fill');
const budgetPercentageText = document.getElementById('budget-percentage-text');
const budgetStatusText = document.getElementById('budget-status-text');
const topExpensesList = document.getElementById('top-expenses-list');
const dailyAverageVal = document.getElementById('daily-average-val');
const btnToggleDetails = document.getElementById('btn-toggle-details');
const budgetDetails = document.getElementById('budget-details');

const transactionListEl = document.getElementById('transaction-list');
const searchInput = document.getElementById('search-input');
const filterMonthInput = document.getElementById('filter-month');
const filterYearInput = document.getElementById('filter-year');

const btnClearAll = document.getElementById('btn-clear-all');
const btnExportCsv = document.getElementById('btn-export-csv');

const selectAllCheckbox = document.getElementById('select-all-checkbox');
const btnDeleteSelected = document.getElementById('btn-delete-selected');
const selectedCountEl = document.getElementById('selected-count');

// Inicialização
document.addEventListener('DOMContentLoaded', () => {

  // Carregar preferência de tema do utilizador
const savedTheme = localStorage.getItem('fincontrol_theme');

  if (savedTheme === 'light') {
    document.body.classList.add('light-theme');
    if (btnThemeToggle) btnThemeToggle.textContent = '🌙';
  }

  if (btnThemeToggle) {
    btnThemeToggle.addEventListener('click', () => {
      document.body.classList.toggle('light-theme');
      const isLight = document.body.classList.contains('light-theme');
      
      // Mudar o ícone do botão
      btnThemeToggle.textContent = isLight ? '🌙' : '☀️';
      
      // Guardar preferência no LocalStorage
      localStorage.setItem('fincontrol_theme', isLight ? 'light' : 'dark');
    });
  }

  setDefaultDateSelects();
  renderApp();
  setupEventListeners();
});

// Configurar a data de hoje por defeito nos seletores
function setDefaultDateSelects() {
  const today = new Date();
  const day = String(today.getDate()).padStart(2, '0');
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const year = String(today.getFullYear());

  if (dayInput && !dayInput.value) dayInput.value = day;
  if (monthInput && !monthInput.value) monthInput.value = month;
  if (yearInput && !yearInput.value) yearInput.value = year;
}

// Configurar Eventos
function setupEventListeners() {
  if (form) {
    form.addEventListener('submit', handleAddTransaction);
  }

  if (searchInput) {
    searchInput.addEventListener('input', renderApp);
  }

  if (filterMonthInput) {
    filterMonthInput.addEventListener('change', renderApp);
  }

  if (filterYearInput) {
    filterYearInput.addEventListener('change', renderApp);
  }

  if (btnClearAll) {
    btnClearAll.addEventListener('click', handleClearAll);
  }

  if (btnExportCsv) {
    btnExportCsv.addEventListener('click', handleExportCSV);
  }

  if (btnCancelEdit) {
    btnCancelEdit.addEventListener('click', handleCancelEdit);
  }

  if (selectAllCheckbox) {
  selectAllCheckbox.addEventListener('change', handleSelectAll);
}

if (btnDeleteSelected) {
  btnDeleteSelected.addEventListener('click', handleDeleteSelected);
}

  if (btnToggleDetails && budgetDetails) {
    btnToggleDetails.addEventListener('click', () => {
      budgetDetails.classList.toggle('hidden');
      if (budgetDetails.classList.contains('hidden')) {
        btnToggleDetails.textContent = 'Ver Detalhes';
      } else {
        btnToggleDetails.textContent = 'Ocultar Detalhes';
      }
    });
  }
}

// Formatar moeda em Real (R$)
function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
}

// Função auxiliar para rolar até o bloco de transação e focar no primeiro campo
function focusTransactionStart() {
  if (!descriptionInput) return;

  const block =
    descriptionInput.closest('section, .card, .form-container, .transaction-form') ||
    form;

  block?.scrollIntoView({
    behavior: 'smooth',
    block: 'nearest',
  });

  requestAnimationFrame(() => {
    descriptionInput.focus({ preventScroll: true });
  });
}

// Adicionar ou editar transação
function handleAddTransaction(e) {
  e.preventDefault();

  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const type = typeInput.value;
  const category = categoryInput.value;
  const day = dayInput.value;
  const month = monthInput.value;
  const year = yearInput.value;

  if (!description || isNaN(amount) || amount <= 0) {
    showToast('Por favor, preencha a descrição e um valor válido.', 'error');
    return;
  }

  // MODO DE EDIÇÃO: Atualizar a transação existente
  if (editingId !== null) {
    transactions = transactions.map(t => {
      if (t.id === editingId) {
        return { ...t, description, amount, type, category, day, month, year };
      }
      return t;
    });

    showToast('Transação atualizada com sucesso!', 'success');
    editingId = null;

    // Restaurar o texto original do botão de submit
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.textContent = 'Adicionar Transação';

    // Ocultar o botão de cancelar após atualizar
    if (btnCancelEdit) btnCancelEdit.style.display = 'none';
  } else {
    // MODO DE CRIAÇÃO: Adicionar nova transação
    const newTransaction = {
      id: Date.now(),
      description,
      amount,
      type,
      category,
      day,
      month,
      year
    };

    transactions.push(newTransaction);
    showToast('Transação adicionada com sucesso!', 'success');
  }

  // Remover a moldura de destaque de edição do formulário
  if (form) form.classList.remove('editing-active');

  saveToLocalStorage();
  renderApp();
  form.reset();
  if (typeof setDefaultDateSelects === 'function') {
    setDefaultDateSelects(); // Restaura a data de hoje nos selects, se aplicável
  }

  // Volta para o início do bloco de preenchimento e foca na descrição
  focusTransactionStart();
}

// Copiar transação para o próximo mês
function handleDuplicateNextMonth(id) {
  const original = transactions.find(t => t.id === id);
  if (!original) return;

  let currentMonth = Number(original.month);
  let currentYear = Number(original.year);

  // Avança o mês; se passar de 12 (dezembro), vira mês 1 do próximo ano
  let nextMonth = currentMonth + 1;
  let nextYear = currentYear;

  if (nextMonth > 12) {
    nextMonth = 1;
    nextYear += 1;
  }

  // Ajusta o dia caso o próximo mês tenha menos dias (ex.: 31/01 -> 28/02 ou 29/02)
  const maxDaysInNextMonth = new Date(nextYear, nextMonth, 0).getDate();
  const safeDayNum = Math.min(Number(original.day) || 1, maxDaysInNextMonth);

  // Mantém o mesmo formato que você já usa em day/month/year (ex.: "05" ou "5")
  const formattedDay =
    typeof original.day === 'string' && original.day.startsWith('0')
      ? String(safeDayNum).padStart(2, '0')
      : String(safeDayNum);

  const formattedMonth =
    typeof original.month === 'string' && original.month.startsWith('0')
      ? String(nextMonth).padStart(2, '0')
      : String(nextMonth);

  const duplicatedTransaction = {
    id: Date.now(),
    description: original.description,
    amount: original.amount,
    type: original.type,
    category: original.category,
    day: formattedDay,
    month: formattedMonth,
    year: String(nextYear)
  };

  transactions.push(duplicatedTransaction);
  saveToLocalStorage();
  renderApp();

  if (typeof showToast === 'function') {
    showToast(
      `Transação copiada para ${formattedMonth}/${nextYear}!`,
      'success'
    );
  }
}


// Remover transação individual
function handleDeleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveToLocalStorage();
  renderApp();
  showToast('Transação removida com sucesso.', 'info');
}

// Limpar todas as transações
function handleClearAll() {
  if (transactions.length === 0) {
    showToast('Não existem transações para apagar.', 'info');
    return;
  }

  if (confirm('Tem certeza que deseja apagar todas as transações do histórico?')) {
    transactions = [];
    saveToLocalStorage();
    renderApp();
    showToast('Todas as transações foram apagadas.', 'success');
  }
}

// Guardar no LocalStorage
function saveToLocalStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

// Obter transações filtradas
function getFilteredTransactions() {
  const searchVal = searchInput ? searchInput.value.toLowerCase().trim() : '';
  const selectedMonth = filterMonthInput ? filterMonthInput.value : '';
  const selectedYear = filterYearInput ? filterYearInput.value : '';

  return transactions.filter(t => {
    // Filtro por descrição ou categoria
    const matchesSearch = t.description.toLowerCase().includes(searchVal) ||
                          t.category.toLowerCase().includes(searchVal);

    // Filtro por mês
    const matchesMonth = !selectedMonth || 
      String(t.month).padStart(2, '0') === String(selectedMonth).padStart(2, '0');

    // Filtro por ano
    const matchesYear = !selectedYear || String(t.year) === String(selectedYear);

    return matchesSearch && matchesMonth && matchesYear;
  });
}

// Atualizar toda a interface
function renderApp() {
  const filtered = getFilteredTransactions();
  renderSummary(filtered);
  renderTable(filtered);
  renderBudgetHealth(filtered);
  renderChart(filtered);
}

// Renderizar o resumo financeiro (Cards)
function renderSummary(dataList) {
  let entradas = 0;
  let saidas = 0;
  let pendentesSaidas = 0;
  let registrosTotal = 0;

  dataList.forEach(t => {
    const amount = Number(t.amount) || 0;
    const status = typeof getTxStatus === 'function'
      ? getTxStatus(t)
      : (t.status === 'pendente' || t.status === 'registro' ? t.status : 'pago');

    if (status === 'pago' || status === 'registro') {
      if (t.type === 'entrada') {
        entradas += amount;
      } else {
        saidas += amount;
      }
      if (status === 'registro') {
        registrosTotal += amount;
      }
    } else if (status === 'pendente') {
      if (t.type === 'saida') {
        pendentesSaidas += amount;
      }
    }
  });

  const saldo = entradas - saidas;

  if (totalEntradasEl) totalEntradasEl.textContent = formatCurrency(entradas);
  if (totalSaidasEl) totalSaidasEl.textContent = formatCurrency(saidas);
  if (totalSaldoEl) {
    totalSaldoEl.textContent = formatCurrency(saldo);
    if (saldo < 0) {
      totalSaldoEl.style.color = '#ef4444';
    } else {
      totalSaldoEl.style.color = '';
    }
  }

  // Opcional: use pendentesSaidas e registrosTotal se quiser exibir em subtítulos/cards extras
  // console.log({ pendentesSaidas, registrosTotal });
}

// Função auxiliar para converter a data da transação em timestamp de forma segura
function getTransactionTimestamp(t) {
  const year = Number(t.year);
  const month = Number(t.month);
  const day = Number(t.day);

  if (year && month && day) {
    return new Date(year, month - 1, day).getTime();
  }

  if (t.date) {
    const parsed = new Date(t.date).getTime();
    if (!Number.isNaN(parsed)) return parsed;
  }

  return 0;
}

// Renderizar Tabela do Histórico
function renderTable(dataList) {
  if (!transactionListEl) return;

  transactionListEl.innerHTML = '';

  if (dataList.length === 0) {
    transactionListEl.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; color: #9ca3af; padding: 20px;">
          Nenhuma transação encontrada.
        </td>
      </tr>
    `;
    return;
  }

  // Ordenar por data (da mais recente para a mais antiga) usando year/month/day
  const sorted = [...dataList].sort((a, b) => {
    const diff = getTransactionTimestamp(b) - getTransactionTimestamp(a);
    if (diff !== 0) return diff;
    return (Number(b.id) || 0) - (Number(a.id) || 0);
  });

  sorted.forEach(t => {
    const tr = document.createElement('tr');

    const formattedDate = `${t.day}/${t.month}/${t.year}`;
    const formattedAmount = formatCurrency(t.amount);
    const typeBadgeClass = t.type === 'entrada' ? 'badge-entrada' : 'badge-saida';
    const typeText = t.type === 'entrada' ? 'Entrada' : 'Saída';

    const status = typeof normalizeStatus === 'function'
      ? normalizeStatus(t.status)
      : (t.status === 'pendente' || t.status === 'registro' ? t.status : 'pago');

    const statusConfig = {
      pago: { label: '✅ Pago', className: 'status-pago' },
      pendente: { label: '⏳ Pendente', className: 'status-pendente' },
      registro: { label: '📌 Registro', className: 'status-registro' },
    };

    const { label: statusLabel, className: statusClass } = statusConfig[status];

    tr.innerHTML = `
      <td><strong>${escapeHtml(t.description)}</strong></td>
      <td style="color: ${t.type === 'entrada' ? '#22c55e' : '#ef4444'}; font-weight: bold;">
        ${t.type === 'entrada' ? '+' : '-'} ${formattedAmount}
      </td>
      <td><span class="${typeBadgeClass}">${typeText}</span></td>
      <td>${escapeHtml(t.category)}</td>
      <td>${formattedDate}</td>
      <td>
        <button
          type="button"
          class="status-badge ${statusClass}"
          onclick="toggleTransactionStatus('${t.id}')"
          title="Alternar status"
        >
          ${statusLabel}
        </button>
      </td>
      <td style="display: flex; gap: 8px; align-items: center; justify-content: flex-end;">
        <button class="btn-edit" onclick="handleEditTransaction(${t.id})" title="Editar">
          ✏️
        </button>
        <button
          type="button"
          class="btn-duplicate-next-month"
          onclick="handleDuplicateNextMonth(${t.id})"
          title="Copiar para o próximo mês"
        >
          + Próximo mês
        </button>
        <input type="checkbox" class="transaction-checkbox" data-id="${t.id}" onchange="updateSelectionUI()">
      </td>
    `;

    transactionListEl.appendChild(tr);
  });

  // Reseta a caixa de seleção do cabeçalho e atualiza a interface
  if (selectAllCheckbox) selectAllCheckbox.checked = false;
  updateSelectionUI();
}



// Painel de Saúde Financeira
function renderBudgetHealth(dataList) {
  let entradas = 0;
  let saidas = 0;

  dataList.forEach(t => {
    if (t.type === 'entrada') entradas += t.amount;
    else saidas += t.amount;
  });

  let percentage = 0;
  if (entradas > 0) {
    percentage = Math.round((saidas / entradas) * 100);
  } else if (saidas > 0) {
    percentage = 100;
  }

  if (progressBarFill) {
    progressBarFill.style.width = `${Math.min(percentage, 100)}%`;
    if (percentage > 90) {
      progressBarFill.style.backgroundColor = '#ef4444';
    } else if (percentage > 70) {
      progressBarFill.style.backgroundColor = '#f59e0b';
    } else {
      progressBarFill.style.backgroundColor = '#22c55e';
    }
  }

  if (budgetPercentageText) {
    budgetPercentageText.textContent = `${percentage}% do orçamento utilizado`;
  }

  if (budgetStatusText) {
    if (percentage > 100) {
      budgetStatusText.textContent = 'Atenção: Orçamento Excedido!';
      budgetStatusText.style.color = '#ef4444';
    } else if (percentage > 80) {
      budgetStatusText.textContent = 'Alerta: Próximo do limite!';
      budgetStatusText.style.color = '#f59e0b';
    } else {
      budgetStatusText.textContent = 'Situação Estável';
      budgetStatusText.style.color = '#22c55e';
    }
  }

  // Lista dos Maiores Gastos
  if (topExpensesList) {
    const saidasOnly = dataList.filter(t => t.type === 'saida');
    const sortedExpenses = saidasOnly.sort((a, b) => b.amount - a.amount).slice(0, 3);

    topExpensesList.innerHTML = '';
    if (sortedExpenses.length === 0) {
      topExpensesList.innerHTML = '<li>Sem gastos registados</li>';
    } else {
      sortedExpenses.forEach(exp => {
        const li = document.createElement('li');
        li.textContent = `${exp.description} (${exp.category}): ${formatCurrency(exp.amount)}`;
        topExpensesList.appendChild(li);
      });
    }
  }

  // Média Diária de Gastos
  if (dailyAverageVal) {
    const saidasOnly = dataList.filter(t => t.type === 'saida');
    const totalSaidas = saidasOnly.reduce((acc, t) => acc + t.amount, 0);

    const uniqueDays = new Set(saidasOnly.map(t => t.date)).size || 1;
    const media = totalSaidas / uniqueDays;

    dailyAverageVal.textContent = `${formatCurrency(media)} / dia`;
  }
}

// Renderizar Gráfico por Categoria
function renderChart(dataList) {
  const canvas = document.getElementById('finance-chart');
  if (!canvas || typeof Chart === 'undefined') return;

  const categoriesMap = {};
  dataList.filter(t => t.type === 'saida').forEach(t => {
    categoriesMap[t.category] = (categoriesMap[t.category] || 0) + t.amount;
  });

  const labels = Object.keys(categoriesMap);
  const dataValues = Object.values(categoriesMap);

  if (chartInstance) {
    chartInstance.destroy();
  }

  if (labels.length === 0) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    chartInstance = null;
    return;
  }

  const ctx = canvas.getContext('2d');
  chartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        label: 'Gastos por Categoria',
        data: dataValues,
        backgroundColor: [
          '#ef4444', '#3b82f6', '#f59e0b', '#10b981',
          '#8b5cf6', '#ec4899', '#6366f1', '#14b8a6'
        ],
        borderWidth: 2,
        borderColor: '#1e293b'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: '#cbd5e1',
            font: { size: 12 }
          }
        }
      }
    }
  });
}

// Exportar para ficheiro CSV
function handleExportCSV() {
  const filtered = getFilteredTransactions();

  if (filtered.length === 0) {
    showToast('Não há dados para exportar.', 'info');
    return;
  }

  let csvContent = 'data:text/csv;charset=utf-8,\uFEFF'; // BOM para aceitar acentos no Excel
  csvContent += 'Descricao;Valor;Tipo;Categoria;Data\n';

  filtered.forEach(t => {
    const row = [
      `"${t.description.replace(/"/g, '""')}"`,
      t.amount.toFixed(2),
      t.type,
      `"${t.category.replace(/"/g, '""')}"`,
      `${t.day}/${t.month}/${t.year}`
    ].join(';');
    csvContent += row + '\n';
  });

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `transacoes_${new Date().toISOString().slice(0,10)}.csv`);
  document.body.appendChild(link);

  link.click();
  document.body.removeChild(link);

  showToast('Ficheiro CSV exportado com sucesso!', 'success');
}

// Mensagens Toast
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('show');
  }, 10);

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300);
  }, 3000);
}

// Função para proteção de texto contra scripts maliciosos (XSS)
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Marcar / Desmarcar todas as checkboxes
function handleSelectAll(e) {
  const isChecked = e.target.checked;
  const checkboxes = document.querySelectorAll('.transaction-checkbox');
  
  checkboxes.forEach(cb => {
    cb.checked = isChecked;
  });

  updateSelectionUI();
}

// Atualizar a interface quando uma checkbox muda de estado
function updateSelectionUI() {
  const checkedBoxes = document.querySelectorAll('.transaction-checkbox:checked');
  const totalBoxes = document.querySelectorAll('.transaction-checkbox');
  const count = checkedBoxes.length;

  if (selectedCountEl) selectedCountEl.textContent = count;

  // Mostrar ou ocultar o botão de exclusão em lote
  if (btnDeleteSelected) {
    btnDeleteSelected.style.display = count > 0 ? 'inline-flex' : 'none';
  }

  // Atualizar a checkbox "Selecionar Todos"
  if (selectAllCheckbox && totalBoxes.length > 0) {
    selectAllCheckbox.checked = (count === totalBoxes.length);
  }
}

// Apagar todas as transações selecionadas
function handleDeleteSelected() {
  const checkedBoxes = document.querySelectorAll('.transaction-checkbox:checked');
  if (checkedBoxes.length === 0) return;

  const total = checkedBoxes.length;
  if (confirm(`Tem a certeza de que deseja apagar as ${total} transações selecionadas?`)) {
    const idsToDelete = Array.from(checkedBoxes).map(cb => Number(cb.dataset.id));
    
    // Remover do array
    transactions = transactions.filter(t => !idsToDelete.includes(t.id));
    
    saveToLocalStorage();
    renderApp();
    showToast(`${total} transação(ões) removida(s) com sucesso.`, 'success');
  }
}

// Carregar os dados da transação para o formulário para edição
function handleEditTransaction(id) {
  const transaction = transactions.find(t => t.id === id);
  if (!transaction) return;

  descriptionInput.value = transaction.description;
  amountInput.value = transaction.amount;
  typeInput.value = transaction.type;
  categoryInput.value = transaction.category;
  dayInput.value = transaction.day;
  monthInput.value = transaction.month;
  yearInput.value = transaction.year;

  editingId = id;

  const submitBtn = form.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.textContent = 'Atualizar Transação';

  // Mostrar botão de cancelar e destacar o formulário
  if (btnCancelEdit) btnCancelEdit.style.display = 'inline-flex';
  if (form) form.classList.add('editing-active');

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Cancelar o modo de edição e restaurar o formulário
function handleCancelEdit() {
  editingId = null;
  form.reset();
  setDefaultDateSelects();

  const submitBtn = form.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.textContent = 'Adicionar Transação';
  if (btnCancelEdit) btnCancelEdit.style.display = 'none';
  if (form) form.classList.remove('editing-active');

  showToast('Edição cancelada.', 'info');
}

// Exportar backup em JSON (salva o estado exato do localStorage)
function exportTransactionsBackup() {
  const dataStr = JSON.stringify(transactions, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `flc-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();

  URL.revokeObjectURL(url);
}

// Importar backup em JSON
function importTransactionsBackup(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!Array.isArray(parsed)) {
        alert('Arquivo de backup inválido. O JSON precisa ser uma lista de transações.');
        return;
      }

      const normalized = typeof normalizeTransactions === 'function'
        ? normalizeTransactions(parsed)
        : parsed.map(tx => ({
            ...tx,
            status: ['pago', 'pendente', 'registro'].includes(tx.status) ? tx.status : 'pago',
          }));

      transactions = normalized;
      saveToLocalStorage();

      if (typeof updateDashboard === 'function') {
        updateDashboard();
      } else {
        renderTable(transactions);
      }

      alert(`Backup importado com sucesso! (${transactions.length} transações carregadas)`);
    } catch (error) {
      alert('Erro ao ler o arquivo JSON. Verifique se o arquivo é um backup válido.');
    } finally {
      event.target.value = ''; // Permite importar o mesmo arquivo novamente se precisar
    }
  };

  reader.readAsText(file);
}

function normalizeStatus(status) {
  if (status === 'pendente') return 'pendente';
  if (status === 'registro') return 'registro';
  return 'pago';
}

function toggleTransactionStatus(id) {
  const tx = transactions.find((t) => String(t.id) === String(id));
  if (!tx) return;

  const current = normalizeStatus(tx.status);
  const nextMap = {
    pago: 'pendente',
    pendente: 'registro',
    registro: 'pago',
  };

  tx.status = nextMap[current];
  saveToLocalStorage();

  if (typeof updateDashboard === 'function') {
    updateDashboard();
  } else if (typeof renderApp === 'function') {
    renderApp();
  } else {
    if (typeof renderTable === 'function') renderTable(transactions);
    if (typeof renderSummary === 'function') renderSummary(transactions);
  }
}


function getStatus(tx) {
  if (!tx || !tx.status) return 'pago';
  if (tx.status === 'pendente' || tx.status === 'registro') return tx.status;
  return 'pago';
}

function countsInCurrentBalance(tx) {
  return getStatus(tx) === 'pago';
}

function countsInPendingTotal(tx) {
  return getStatus(tx) === 'pendente';
}

function countsInRecordTotal(tx) {
  return getStatus(tx) === 'registro';
}

function getTxStatus(tx) {
  if (!tx || !tx.status) return 'pago';
  if (tx.status === 'pendente' || tx.status === 'registro') return tx.status;
  return 'pago';
}