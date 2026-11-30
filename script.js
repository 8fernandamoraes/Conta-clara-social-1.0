
// CONTA CLARA SOCIAL - FUNCIONALIDADES
// Protótipo 1.0 - dados armazenados neste navegador

const STORAGE_KEY = "contaClaraMovimentacoes";

const hoje = new Date();
const dataHoje = [
  hoje.getFullYear(),
  String(hoje.getMonth() + 1).padStart(2, "0"),
  String(hoje.getDate()).padStart(2, "0")
].join("-");

// Dados iniciais de demonstração
const dadosIniciais = [
  {
    id: 1,
    type: "entrada",
    description: "Doação de apoiador",
    category: "Doação",
    amount: 500,
    date: dataHoje
  },
  {
    id: 2,
    type: "entrada",
    description: "Campanha solidária",
    category: "Doação",
    amount: 350,
    date: dataHoje
  },
  {
    id: 3,
    type: "saida",
    description: "Compra de alimentos",
    category: "Alimentação",
    amount: 220,
    date: dataHoje
  },
  {
    id: 4,
    type: "saida",
    description: "Material de limpeza",
    category: "Outros",
    amount: 100,
    date: dataHoje
  }
];

// Carrega os dados salvos ou inicia a demonstração
function carregarDados() {
  try {
    const salvos = localStorage.getItem(STORAGE_KEY);

    if (salvos !== null) {
      const dados = JSON.parse(salvos);

      if (Array.isArray(dados)) {
        return dados.filter(item =>
          item &&
          (item.type === "entrada" || item.type === "saida") &&
          typeof item.amount === "number" &&
          Number.isFinite(item.amount) &&
          item.amount > 0 &&
          typeof item.description === "string" &&
          typeof item.category === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(item.date)
        );
      }
    }
  } catch (erro) {
    console.error("Erro ao carregar dados:", erro);
  }

  return [...dadosIniciais];
}

let movimentacoes = carregarDados();

// Elementos da página
const modal = document.querySelector("#modal");
const formulario = document.querySelector("#movement-form");
const menuLateral = document.querySelector("#sidebar");

const formatoMoeda = valor =>
  Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });

function escaparHTML(valor) {
  return String(valor).replace(/[&<>"']/g, caractere => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[caractere]);
}

function formatarData(data) {
  const partes = data.split("-");
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function salvarDados() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(movimentacoes)
    );
    return true;
  } catch (erro) {
    console.error("Não foi possível salvar:", erro);
    alert("Não foi possível salvar os dados neste navegador.");
    return false;
  }
}

// Calcula entradas, despesas e saldo
function calcularResumo() {
  const entradas = movimentacoes
    .filter(item => item.type === "entrada")
    .reduce((total, item) => total + item.amount, 0);

  const despesas = movimentacoes
    .filter(item => item.type === "saida")
    .reduce((total, item) => total + item.amount, 0);

  return {
    entradas,
    despesas,
    saldo: entradas - despesas
  };
}

// Atualiza os cartões financeiros
function atualizarResumo() {
  const resumo = calcularResumo();

  document.querySelector("#total-income").textContent =
    formatoMoeda(resumo.entradas);

  document.querySelector("#total-expense").textContent =
    formatoMoeda(resumo.despesas);

  document.querySelector("#balance").textContent =
    formatoMoeda(resumo.saldo);

  document.querySelector("#legend-income").textContent =
    formatoMoeda(resumo.entradas);

  document.querySelector("#legend-expense").textContent =
    formatoMoeda(resumo.despesas);

  document.querySelector("#report-income").textContent =
    formatoMoeda(resumo.entradas);

  document.querySelector("#report-expense").textContent =
    formatoMoeda(resumo.despesas);

  document.querySelector("#report-balance").textContent =
    formatoMoeda(resumo.saldo);

  const percentual = resumo.entradas > 0
    ? Math.min(100, Math.round(
        (resumo.despesas / resumo.entradas) * 100
      ))
    : 0;

  document.querySelector("#income-percent").textContent =
    percentual + "%";

  const angulo = percentual * 3.6;

  document.querySelector("#donut").style.background =
    `conic-gradient(
      var(--coral) 0deg ${angulo}deg,
      var(--green) ${angulo}deg 360deg
    )`;
}

// Monta uma movimentação na tela
function criarMovimentacao(item) {
  const entrada = item.type === "entrada";
  const sinal = entrada ? "+" : "−";
  const classe = entrada ? "income" : "expense";
  const icone = entrada ? "↙" : "↗";

  return `
    <div class="transaction">
      <div class="transaction-icon ${entrada ? "" : "out"}">
        ${icone}
      </div>

      <div class="transaction-info">
        <strong>${escaparHTML(item.description)}</strong>
        <small>
          ${escaparHTML(item.category)} ·
          ${formatarData(item.date)}
        </small>
      </div>

      <div class="transaction-value ${classe}">
        ${sinal} ${formatoMoeda(item.amount)}
      </div>
    </div>
  `;
}

// Mostra as últimas movimentações
function atualizarListaRecente() {
  const lista = document.querySelector("#recent-list");

  const recentes = [...movimentacoes]
    .sort((a, b) =>
      b.date.localeCompare(a.date) || b.id - a.id
    )
    .slice(0, 5);

  lista.innerHTML = recentes.length
    ? recentes.map(criarMovimentacao).join("")
    : '<p class="muted">Nenhuma movimentação registrada.</p>';
}

// Mostra todas as movimentações com filtros
function atualizarListaCompleta() {
  const lista = document.querySelector("#all-list");
  const busca = document.querySelector("#search").value.toLowerCase();
  const filtro = document.querySelector("#filter-type").value;

  const filtradas = [...movimentacoes]
    .filter(item => {
      const correspondeTexto =
        item.description.toLowerCase().includes(busca) ||
        item.category.toLowerCase().includes(busca);

      const correspondeTipo =
        filtro === "todos" || item.type === filtro;

      return correspondeTexto && correspondeTipo;
    })
    .sort((a, b) =>
      b.date.localeCompare(a.date) || b.id - a.id
    );

  lista.innerHTML = filtradas.length
    ? filtradas.map(criarMovimentacao).join("")
    : '<p class="muted">Nenhuma movimentação encontrada.</p>';
}

// Atualiza todas as áreas do sistema
function atualizarTela() {
  atualizarResumo();
  atualizarListaRecente();
  atualizarListaCompleta();
}

// Navegação entre páginas
function abrirPagina(nome) {
  document.querySelectorAll(".page").forEach(pagina => {
    pagina.classList.toggle(
      "active",
      pagina.id === `page-${nome}`
    );
  });

  document.querySelectorAll(".nav-link").forEach(botao => {
    botao.classList.toggle(
      "active",
      botao.dataset.page === nome
    );
  });

  const titulos = {
    inicio: "Visão geral",
    movimentacoes: "Movimentações",
    campanhas: "Campanhas",
    relatorios: "Relatórios"
  };

  document.querySelector("#page-title").textContent =
    titulos[nome] || "Conta Clara";

  menuLateral.classList.remove("open");
}

document.querySelectorAll(".nav-link").forEach(botao => {
  botao.addEventListener("click", () => {
    abrirPagina(botao.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach(botao => {
  botao.addEventListener("click", () => {
    abrirPagina(botao.dataset.go);
  });
});

// Menu para celular
document.querySelector("#menu-toggle").addEventListener("click", () => {
  menuLateral.classList.toggle("open");
});

// Abre e fecha o formulário
function abrirModal() {
  modal.classList.add("open");
}

function fecharModal() {
  modal.classList.remove("open");
  formulario.reset();
  document.querySelector("#date").value = dataHoje;
}

document.querySelector("#new-movement").addEventListener("click", abrirModal);
document.querySelector("#new-movement-2").addEventListener("click", abrirModal);
document.querySelector("#close-modal").addEventListener("click", fecharModal);
document.querySelector("#cancel-modal").addEventListener("click", fecharModal);

modal.addEventListener("click", evento => {
  if (evento.target === modal) fecharModal();
});

// Salva uma nova movimentação
formulario.addEventListener("submit", evento => {
  evento.preventDefault();

  const tipo = document.querySelector("#type").value;
  const descricao = document.querySelector("#description").value.trim();
  const categoria = document.querySelector("#category").value;
  const valor = Number(document.querySelector("#amount").value);
  const data = document.querySelector("#date").value;

  if (
    !descricao ||
    !Number.isFinite(valor) ||
    valor <= 0 ||
    !data ||
    data > dataHoje ||
    !["entrada", "saida"].includes(tipo)
  ) {
    alert("Confira os dados informados.");
    return;
  }

  const novaMovimentacao = {
    id: Date.now(),
    type: tipo,
    description: descricao,
    category: categoria,
    amount: Math.round(valor * 100) / 100,
    date: data
  };

  movimentacoes.push(novaMovimentacao);

  if (salvarDados()) {
    atualizarTela();
    fecharModal();
    alert("Movimentação registrada com sucesso!");
  } else {
    movimentacoes.pop();
  }
});

// Filtros
document.querySelector("#search").addEventListener(
  "input",
  atualizarListaCompleta
);

document.querySelector("#filter-type").addEventListener(
  "change",
  atualizarListaCompleta
);

// Exporta os dados em CSV
function exportarCSV() {
  const cabecalho = ["Tipo", "Descrição", "Categoria", "Valor", "Data"];

  const linhas = movimentacoes.map(item => [
    item.type === "entrada" ? "Entrada" : "Despesa",
    item.description,
    item.category,
    item.amount.toFixed(2).replace(".", ","),
    formatarData(item.date)
  ]);

  const csv = [cabecalho, ...linhas]
    .map(linha =>
      linha.map(valor =>
        `"${String(valor).replace(/"/g, '""')}"`
      ).join(";")
    )
    .join("\r\n");

  const arquivo = new Blob(
    ["\uFEFF" + csv],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(arquivo);
  const link = document.createElement("a");

  link.href = url;
  link.download = "conta-clara-relatorio.csv";
  link.click();

  URL.revokeObjectURL(url);
}

document.querySelector("#export-csv").addEventListener("click", exportarCSV);
document.querySelector("#export-report").addEventListener("click", exportarCSV);

// Inicialização
document.querySelector("#date").value = dataHoje;

atualizarTela();

console.log("Conta Clara Social iniciado com sucesso!");

