import React, { useEffect, useMemo, useState } from "react";
import OSModule from "./modules/OSModule";
import EstoqueModule from "./modules/EstoqueModule";

const ORDERS_STORAGE_KEY = "manutex:orders";
function normalizeOrder(order) {
  return {
    ...order,
    equipamento: order.equipamento ?? order.ativo ?? "",
    serie: order.serie ?? order.prazo ?? "",
    foto: order.foto ?? "",
  };
}

function loadOrders() {
  try {
    const saved = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return null;
    return parsed.map(normalizeOrder);
  } catch {
    return null;
  }
}

function loadSession() {
  try {
    const saved = localStorage.getItem("manutex:session");
    if (!saved) return null;
    return JSON.parse(saved);
  } catch {
    return null;
  }
}

const initialStatuses = [
  "Aberta",
  "Triagem",
  "Aguardando Aprovação",
  "Aprovada",
  "Em Execução",
  "Aguardando Peças",
  "Em Laboratório",
  "Concluída",
  "Faturada",
  "Cancelada",
];

const initialOrders = [
  {
    id: "OS-2026-001",
    cliente: "Metalúrgica Atlas",
    equipamento: "Torno CNC Romi GL 240",
    prioridade: "Alta",
    serie: "SR-GL240-0001",
    status: "Em Execução",
    categoria: "Corretiva",
    descricao: "Ruído anormal no eixo principal e falha intermitente no painel.",
    horas: 4.5,
    foto: "",
    pecas: [
      { item: "Rolamento 6205", qtd: 2 },
      { item: "Sensor Indutivo M12", qtd: 1 },
    ],
  },
  {
    id: "OS-2026-002",
    cliente: "Usinagem Prime",
    equipamento: "Centro de Usinagem VF-2",
    prioridade: "Média",
    serie: "VF2-2026-014",
    status: "Triagem",
    categoria: "Preventiva",
    descricao: "Checklist semestral e inspeção de lubrificação.",
    horas: 2,
    foto: "",
    pecas: [],
  },
  {
    id: "OS-2026-003",
    cliente: "Corte Laser BR",
    equipamento: "Prensa Hidráulica PH-80",
    prioridade: "Crítica",
    serie: "PH80-9931",
    status: "Aguardando Peças",
    categoria: "Corretiva",
    descricao: "Vazamento em linha hidráulica e necessidade de kit de vedação.",
    horas: 1.5,
    foto: "",
    pecas: [{ item: "Kit Vedação PH-80", qtd: 1 }],
  },
  {
    id: "OS-2026-004",
    cliente: "Mecânica União",
    equipamento: "Compressor Schulz SRP 4015",
    prioridade: "Baixa",
    serie: "SRP4015-778",
    status: "Aberta",
    categoria: "Instalação",
    descricao: "Instalação inicial e parametrização básica.",
    horas: 0,
    foto: "",
    pecas: [],
  },
].map(normalizeOrder);

const initialItems = [
  { codigo: "ITM-001", descricao: "Rolamento 6205", unidade: "UN", local: "A1-02", saldo: 18, minimo: 8, fabricante: "SKF" },
  { codigo: "ITM-002", descricao: "Sensor Indutivo M12", unidade: "UN", local: "B3-04", saldo: 3, minimo: 5, fabricante: "Sick" },
  { codigo: "ITM-003", descricao: "Kit Vedação PH-80", unidade: "KIT", local: "C2-01", saldo: 0, minimo: 2, fabricante: "Parker" },
  { codigo: "ITM-004", descricao: "Óleo Hidráulico ISO 68", unidade: "LT", local: "Q1-01", saldo: 42, minimo: 20, fabricante: "Mobil" },
];

const initialRequests = [
  { id: "SOL-001", solicitante: "Carlos Silva", setor: "Campo", status: "Aberta", itens: 2 },
  { id: "SOL-002", solicitante: "Ana Souza", setor: "Laboratório", status: "Em Separação", itens: 1 },
  { id: "SOL-003", solicitante: "João Lima", setor: "Campo", status: "Atendida", itens: 3 },
];

const navItems = [
  { key: "welcome", label: "Início", perms: ["all"] },
  { key: "dashboard", label: "Dashboard", perms: ["all"] },
  { key: "cadastros", label: "Cadastros", perms: ["admin", "manager"] },
  { key: "permissoes", label: "Permissões", perms: ["admin"] },
  { key: "os-module", label: "Módulo OS", perms: ["all"] },
  { key: "estoque-module", label: "Módulo Estoque", perms: ["all"] },
  { key: "parametrizacoes", label: "Parametrizações", perms: ["admin"] },
  { key: "tecnicos", label: "Técnico", perms: ["all"] },
];

function priorityClass(prioridade) {
  if (prioridade === "Crítica") return "badge danger";
  if (prioridade === "Alta") return "badge primary";
  if (prioridade === "Média") return "badge warning";
  return "badge";
}

function formatSerie(serie) {
  return serie || "Não informado";
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Falha ao ler a imagem."));
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [activeView, setActiveView] = useState("welcome");
  const [statuses] = useState(initialStatuses);
  const [orders, setOrders] = useState(() => loadOrders() || initialOrders);
  const [items, setItems] = useState(initialItems);
  const [requests] = useState(initialRequests);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("serie");
  const [session, setSession] = useState(() => loadSession() || null);
  const permissions = {
    admin: ["all", "manage_users", "manage_cadastros"],
    manager: ["all", "manage_os"],
    operator: ["read_os", "read_estoque"],
  };

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [newOrder, setNewOrder] = useState({
    cliente: "",
    equipamento: "",
    serie: "",
    prioridade: "Média",
    status: "Triagem",
    categoria: "Corretiva",
    descricao: "",
    foto: "",
  });

  function login(username, password) {
    const users = {
      admin: { nome: "Admin", role: "admin", senha: "admin" },
      manager: { nome: "Gerente", role: "manager", senha: "manager" },
      operator: { nome: "Operador", role: "operator", senha: "operator" },
    };
    const user = users[username];
    if (user && user.senha === password) {
      setSession({ nome: user.nome, role: user.role });
      setActiveView("welcome");
      return true;
    }
    return false;
  }

  function logout() {
    setSession(null);
    setActiveView("welcome");
  }

  useEffect(() => {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    if (session) localStorage.setItem("manutex:session", JSON.stringify(session));
    else localStorage.removeItem("manutex:session");
  }, [session]);

  const filteredOrders = useMemo(() => {
    const q = query.toLowerCase().trim();
    let filtered = orders;
    if (q) {
      filtered = orders.filter((os) =>
        [os.id, os.cliente, os.equipamento, os.serie, os.status, os.categoria]
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }

    if (sortBy === "serie") {
      filtered = [...filtered].sort((a, b) => String(a.serie).localeCompare(String(b.serie)));
    } else if (sortBy === "prioridade") {
      const order = { Crítica: 0, Alta: 1, Média: 2, Baixa: 3 };
      filtered = [...filtered].sort((a, b) => (order[a.prioridade] ?? 99) - (order[b.prioridade] ?? 99));
    }
    return filtered;
  }, [orders, query, sortBy]);

  const stats = useMemo(() => {
    const abertas = orders.filter((o) => !["Concluída", "Faturada", "Cancelada"].includes(o.status)).length;
    const emTriagem = orders.filter((o) => o.status === "Triagem").length;
    const estoqueBaixo = items.filter((i) => i.saldo <= i.minimo).length;
    const pendentes = requests.filter((r) => ["Aberta", "Em Separação"].includes(r.status)).length;
    return { abertas, emTriagem, estoqueBaixo, pendentes };
  }, [orders, items, requests]);

  function createOrder() {
    const next = normalizeOrder({
      id: `OS-2026-${String(orders.length + 1).padStart(3, "0")}`,
      ...newOrder,
      horas: 0,
      pecas: [],
    });
    setOrders((prev) => [next, ...prev]);
    setNewOrderOpen(false);
    setPhotoError("");
    setNewOrder({
      cliente: "",
      equipamento: "",
      serie: "",
      prioridade: "Média",
      status: "Triagem",
      categoria: "Corretiva",
      descricao: "",
      foto: "",
    });
  }

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Selecione uma imagem válida.");
      return;
    }
    try {
      const photoDataUrl = await readFileAsDataURL(file);
      setNewOrder((prev) => ({ ...prev, foto: photoDataUrl }));
      setPhotoError("");
    } catch {
      setPhotoError("Não foi possível carregar a foto.");
    }
  }

  if (!session) {
    return (
      <div className="app-shell" style={{ minHeight: "100vh", gridTemplateColumns: "1fr" }}>
        <main className="content" style={{ padding: 22 }}>
          <section className="panel" style={{ maxWidth: 420, margin: "60px auto" }}>
            <div className="panel-header"><h3>Login</h3></div>
            <div className="panel-body" style={{ display: "grid", gap: 8 }}>
              <label className="field"><span>Usuário</span><input className="input" value={loginUsername} onChange={(e) => setLoginUsername(e.target.value)} /></label>
              <label className="field"><span>Senha</span><input className="input" type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} /></label>
              <button className="btn primary" onClick={() => {
                const ok = login(loginUsername, loginPassword);
                if (!ok) setLoginError("Usuário ou senha incorretos");
              }}>Entrar</button>
              {loginError && <div style={{ color: "red" }}>{loginError}</div>}
              <small>Use admin/admin, manager/manager, operator/operator</small>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <h1>Manutex OS & Estoque</h1>
          <p>ERP industrial em Kanban</p>
        </div>
        <nav className="menu">
          {navItems.filter((item) => item.perms.includes(session.role) || item.perms.includes("all")).map((item) => (
            <button
              key={item.key}
              className={activeView === item.key ? "menu-item active" : "menu-item"}
              onClick={() => setActiveView(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="content">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "12px 22px" }}>
          <div>
            <small>Usuário:</small>
            <strong style={{ marginLeft: 5 }}>{session.nome} ({session.role})</strong>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn" onClick={logout}>Logout</button>
          </div>
        </div>
        <header className="topbar">
          <div>
            <h2>Sistema de Serviços com Estoque</h2>
            <p>Controle de triagens, equipamentos, estoque e solicitações.</p>
          </div>
          <div className="topbar-actions">
            <input
              className="input search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar OS, cliente, equipamento ou série..."
            />
            <select className="input" style={{ maxWidth: "220px" }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="serie">Ordenar por série</option>
              <option value="prioridade">Ordenar por prioridade</option>
            </select>
            <button className="btn primary" onClick={() => setNewOrderOpen(true)}>+ Nova Triagem</button>
          </div>
        </header>

        {activeView === "welcome" && (
          <section className="panel" style={{ margin: "22px", padding: "20px" }}>
            <div className="panel-header"><h3>Bem-vindo ao Manutex OS & Estoque</h3></div>
            <div className="panel-body">
              <p>Use o menu para acessar o Kanban, estoque e solicitações. Suas triagens são salvas automaticamente no navegador.</p>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button className="btn primary" onClick={() => setActiveView("os-module")}>Ver Kanban</button>
                <button className="btn" onClick={() => setActiveView("estoque-module")}>Ver Estoque</button>
                <button className="btn" onClick={() => setNewOrderOpen(true)}>Nova Triagem</button>
              </div>
            </div>
          </section>
        )}

        <section className="stats-grid">
          <StatCard title="OS abertas" value={stats.abertas} />
          <StatCard title="Em triagem" value={stats.emTriagem} />
          <StatCard title="Itens em estoque baixo" value={stats.estoqueBaixo} />
          <StatCard title="Solicitações pendentes" value={stats.pendentes} />
        </section>

        {activeView === "dashboard" && (
          <section className="two-col">
            <div className="panel">
              <div className="panel-header"><h3>Resumo operacional</h3></div>
              <div className="panel-body stack">
                {statuses.map((status) => {
                  const total = orders.filter((o) => o.status === status).length;
                  return (
                    <div key={status} className="row-card">
                      <span>{status}</span>
                      <span className="badge">{total}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="panel">
              <div className="panel-header"><h3>Alertas de estoque</h3></div>
              <div className="panel-body stack">
                {items.filter((i) => i.saldo <= i.minimo).map((item) => (
                  <div key={item.codigo} className="card-soft">
                    <strong>{item.descricao}</strong>
                    <small>Saldo: {item.saldo} | Mínimo: {item.minimo} | Local: {item.local}</small>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {activeView === "os-module" && (
          <OSModule
            orders={filteredOrders}
            setOrders={setOrders}
            statuses={statuses}
            setSelectedOrder={setSelectedOrder}
            setDraggedId={setDraggedId}
            draggedId={draggedId}
            priorityClass={priorityClass}
            setNewOrderOpen={setNewOrderOpen}
          />
        )}

        {activeView === "estoque-module" && (
          <EstoqueModule items={items} setItems={setItems} requests={requests} />
        )}

        {activeView === "tecnicos" && (
          <section className="card-grid">
            {[
              { nome: "Carlos Silva", esp: "CNC / Campo", status: "Em atendimento" },
              { nome: "Ana Souza", esp: "Hidráulica / Laboratório", status: "Em laboratório" },
              { nome: "João Lima", esp: "Preventiva / Campo", status: "Disponível" },
            ].map((tec) => (
              <div key={tec.nome} className="panel">
                <div className="panel-body">
                  <strong>{tec.nome}</strong>
                  <p>{tec.esp}</p>
                  <span className="badge">{tec.status}</span>
                </div>
              </div>
            ))}
          </section>
        )}

        {activeView === "cadastros" && (
          <section className="card-grid">
            {[
              "Clientes",
              "Equipamentos",
              "Categorias de OS",
              "Fornecedores",
              "Almoxarifados / Locais",
              "Itens de estoque",
            ].map((cad) => (
              <div key={cad} className="panel">
                <div className="panel-body">
                  <strong>{cad}</strong>
                  <p>Cadastro base para parametrização do sistema.</p>
                </div>
              </div>
            ))}
          </section>
        )}

        {activeView === "permissoes" && (
          <section style={{ padding: "0 22px 22px" }}>
            <div className="panel">
              <div className="panel-header"><h3>Gestão de Permissões</h3></div>
              <div className="panel-body stack">
                <div className="row-card">
                  <div><strong>Perfis</strong></div>
                  <div>admin, manager, operator</div>
                </div>
                <div className="row-card">
                  <div><strong>Regra</strong></div>
                  <div>admin: acesso total; manager: OS + cadastros; operator: leitura</div>
                </div>
                <div className="row-card">
                  <div><strong>Usuários do sistema</strong></div>
                  <div>
                    <ul style={{ margin: 0, paddingLeft: 18 }}>
                      <li>admin (Administrador)</li>
                      <li>manager (Gerente)</li>
                      <li>operator (Operador)</li>
                    </ul>
                  </div>
                </div>
                <div className="row-card">
                  <div><strong>Notificação</strong></div>
                  <div>Somente admin cria/edita perfis e permissões</div>
                </div>
              </div>
            </div>
          </section>
        )}

        {activeView === "parametrizacoes" && (
          <section className="two-col" style={{ padding: "0 22px 22px" }}>
            <div className="panel">
              <div className="panel-header"><h3>Parâmetros do Sistema</h3></div>
              <div className="panel-body">
                <div className="row-card">
                  <div><strong>Padrão de entrada</strong></div>
                  <div>Status inicial: Triagem</div>
                </div>
                <div className="row-card">
                  <div><strong>Permissões de criação de OS</strong></div>
                  <div>admin, manager</div>
                </div>
                <div className="row-card">
                  <div><strong>Política de estoque mínimo</strong></div>
                  <div>{"Saldo <= mínimo => alerta"}</div>
                </div>
              </div>
            </div>
            <div className="panel">
              <div className="panel-header"><h3>Configurações de usuários</h3></div>
              <div className="panel-body stack">
                <div className="row-card">Usuário Admin: acesso total</div>
                <div className="row-card">Gerente: acesso a OS e parâmetros</div>
                <div className="row-card">Operador: acesso leitura</div>
              </div>
            </div>
          </section>
        )}
      </main>

      {selectedOrder && (
        <div className="modal-backdrop" onClick={() => setSelectedOrder(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{selectedOrder.id} • {selectedOrder.cliente}</h3>
              <button className="btn" onClick={() => setSelectedOrder(null)}>Fechar</button>
            </div>

            <div className="tabs-line">
              <span className="tab-pill active">Cadastro</span>
              <span className="tab-pill">Equipamento</span>
              <span className="tab-pill">Itens</span>
              <span className="tab-pill">Serviços</span>
              <span className="tab-pill">Checklist</span>
              <span className="tab-pill">Observações</span>
              <span className="tab-pill">Ferramentas</span>
              <span className="tab-pill">Veículos</span>
              <span className="tab-pill">Totalização</span>
            </div>

            <div className="detail-grid">
              <Info label="Cliente" value={selectedOrder.cliente} />
              <Info label="Equipamento" value={selectedOrder.equipamento} />
              <Info label="Série" value={formatSerie(selectedOrder.serie)} />
              <Info label="Categoria" value={selectedOrder.categoria} />
              <Info label="Status" value={selectedOrder.status} />
              <Info label="Prioridade" value={selectedOrder.prioridade} />
              <div className="info-box span-2">
                <small>Descrição da OS</small>
                <strong>{selectedOrder.descricao}</strong>
              </div>
              <div className="info-box span-2">
                <small>Foto da triagem</small>
                {selectedOrder.foto ? (
                  <img src={selectedOrder.foto} alt={`Foto da ${selectedOrder.id}`} className="triagem-photo" />
                ) : (
                  <p>Nenhuma foto vinculada.</p>
                )}
              </div>
              <div className="info-box span-2">
                <small>Itens vinculados</small>
                {selectedOrder.pecas.length ? (
                  selectedOrder.pecas.map((p, i) => (
                    <div key={i} className="row-card">
                      <span>{p.item}</span>
                      <span className="badge">Qtd: {p.qtd}</span>
                    </div>
                  ))
                ) : (
                  <p>Nenhuma peça vinculada.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {newOrderOpen && (
        <div className="modal-backdrop" onClick={() => setNewOrderOpen(false)}>
          <div className="modal small" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Triagem</h3>
              <button className="btn" onClick={() => setNewOrderOpen(false)}>Fechar</button>
            </div>

            <div className="form-grid">
              <Field label="Cliente">
                <input className="input" value={newOrder.cliente} onChange={(e) => setNewOrder({ ...newOrder, cliente: e.target.value })} />
              </Field>
              <Field label="Equipamento">
                <input className="input" value={newOrder.equipamento} onChange={(e) => setNewOrder({ ...newOrder, equipamento: e.target.value })} />
              </Field>
              <Field label="Série">
                <input className="input" value={newOrder.serie} onChange={(e) => setNewOrder({ ...newOrder, serie: e.target.value })} />
              </Field>
              <Field label="Prioridade">
                <select className="input" value={newOrder.prioridade} onChange={(e) => setNewOrder({ ...newOrder, prioridade: e.target.value })}>
                  <option>Baixa</option>
                  <option>Média</option>
                  <option>Alta</option>
                  <option>Crítica</option>
                </select>
              </Field>
              <Field label="Categoria">
                <select className="input" value={newOrder.categoria} onChange={(e) => setNewOrder({ ...newOrder, categoria: e.target.value })}>
                  <option>Corretiva</option>
                  <option>Preventiva</option>
                  <option>Instalação</option>
                  <option>Laboratório</option>
                </select>
              </Field>
              <Field label="Status">
                <select className="input" value={newOrder.status} onChange={(e) => setNewOrder({ ...newOrder, status: e.target.value })}>
                  {statuses.map((status) => <option key={status}>{status}</option>)}
                </select>
              </Field>
              <div className="span-2">
                <Field label="Foto do equipamento">
                  <label className="photo-upload">
                    <input
                      className="photo-input"
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoChange}
                    />
                    <span>{newOrder.foto ? "Trocar foto" : "Abrir câmera / anexar foto"}</span>
                  </label>
                  <small>Em celular compatível, este campo tenta abrir a câmera traseira. A imagem fica salva nesta triagem, no navegador.</small>
                  {photoError && <small style={{ color: "#b91c1c" }}>{photoError}</small>}
                  {newOrder.foto && <img src={newOrder.foto} alt="Pré-visualização" className="triagem-photo" />}
                </Field>
              </div>
              <div className="span-2">
                <Field label="Descrição">
                  <textarea className="input area" value={newOrder.descricao} onChange={(e) => setNewOrder({ ...newOrder, descricao: e.target.value })} />
                </Field>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn" onClick={() => setNewOrderOpen(false)}>Cancelar</button>
              <button className="btn primary" onClick={createOrder}>Criar OS</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div className="panel stat-card">
      <div className="panel-body">
        <small>{title}</small>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div className="info-box">
      <small>{label}</small>
      <strong>{value}</strong>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
