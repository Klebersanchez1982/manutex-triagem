import React, { useMemo, useState } from "react";

export default function OSModule({ orders, setOrders, statuses, setSelectedOrder, setDraggedId, draggedId, priorityClass, setNewOrderOpen }) {
  const [statusFilter, setStatusFilter] = useState("Todas");

  const filtered = useMemo(() => {
    if (statusFilter === "Todas") return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  return (
    <section className="panel" style={{ margin: 22 }}>
      <div className="panel-header"><h3>Módulo Ordem de Serviço - Rotinas</h3></div>
      <div className="panel-body">
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <button className="btn primary" onClick={() => setNewOrderOpen(true)}>Criar nova triagem</button>
          <select className="input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option>Todas</option>
            {statuses.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div style={{ marginTop: 14 }}>
          {filtered.length === 0 ? <p>Nenhuma OS no filtro selecionado.</p> : (
            <div className="kanban-wrap">
              {statuses.map((status) => {
                const column = filtered.filter((o) => o.status === status);
                return (
                  <div key={status} className="kanban-column" onDragOver={(e) => e.preventDefault()} onDrop={() => draggedId && setOrders((prev) => prev.map((o) => o.id === draggedId ? { ...o, status } : o))}>
                    <div className="kanban-header"><h3>{status}</h3><span className="badge">{column.length}</span></div>
                    <div className="kanban-body">
                      {column.map((os) => (
                        <button key={os.id} className="os-card" draggable onDragStart={() => setDraggedId(os.id)} onDragEnd={() => setDraggedId(null)} onClick={() => setSelectedOrder(os)}>
                          <strong>{os.id}</strong><br />
                          {os.cliente} • {os.equipamento}<br />
                          Série: {os.serie || "Não informada"}<br />
                          <span className={priorityClass(os.prioridade)}>{os.prioridade}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
