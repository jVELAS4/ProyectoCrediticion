import { useState, useCallback, useEffect, useRef } from "react";

/* ═══════════════════════════════════════════════════
   VALIDACIONES GUATEMALTECAS
═══════════════════════════════════════════════════ */
function validarDPI(dpi) {
  const d = dpi.replace(/\s|-/g, "");
  if (!/^\d+$/.test(d)) return [false, "El DPI solo debe contener dígitos numéricos."];
  if (d.length !== 13) return [false, `Debe tener 13 dígitos (ingresó ${d.length}).`];
  if (new Set(d).size === 1) return [false, "El DPI no puede tener todos los dígitos iguales."];
  const depto = parseInt(d.slice(4, 6));
  if (depto < 1 || depto > 22) return [false, `Código de departamento '${d.slice(4,6)}' inválido (01-22).`];
  return [true, "DPI válido."];
}

function validarNIT(nit) {
  const n = nit.trim().toUpperCase();
  if (n === "CF") return [true, "NIT válido (Consumidor Final)."];
  const clean = n.replace("-", "");
  if (!/^\d+$/.test(clean)) return [false, "El NIT solo debe contener dígitos y un guión opcional."];
  if (clean.length < 2) return [false, "NIT demasiado corto."];
  const numero = clean.slice(0, -1);
  const verificador = parseInt(clean.slice(-1));
  let factor = numero.length + 1, suma = 0;
  for (const d of numero) { suma += parseInt(d) * factor; factor--; }
  const resto = suma % 11;
  const dvEsperado = resto === 0 ? 0 : resto === 1 ? 0 : 11 - resto;
  if (verificador !== dvEsperado) return [false, `Dígito verificador incorrecto. Se esperaba '${dvEsperado}'.`];
  return [true, "NIT válido."];
}

const fmtDPI = (d) => { const s = d.replace(/\s/g, ""); return s.length === 13 ? `${s.slice(0,4)} ${s.slice(4,9)} ${s.slice(9)}` : d; };
const fmtNIT = (n) => { const s = n.toUpperCase().replace("-",""); return s === "CF" ? "CF" : s.length >= 2 ? `${s.slice(0,-1)}-${s.slice(-1)}` : n; };
const fmtQ   = (v) => `Q ${Number(v).toLocaleString("es-GT", { minimumFractionDigits: 2 })}`;

/* ═══════════════════════════════════════════════════
   ESTRUCTURAS DE DATOS: BST + LISTA ENLAZADA
═══════════════════════════════════════════════════ */
class RegistroCrediticio {
  constructor(id, institucion, saldo, alturaMora, diasAtraso, fecha) {
    this.id = id; this.institucion = institucion; this.saldo = saldo;
    this.alturaMora = alturaMora; this.diasAtraso = diasAtraso;
    this.fecha = fecha; this.siguiente = null;
  }
}

class ListaHistorial {
  constructor() { this.cabeza = null; this._total = 0; }
  agregar(r) {
    if (!this.cabeza) { this.cabeza = r; }
    else { let a = this.cabeza; while (a.siguiente) a = a.siguiente; a.siguiente = r; }
    this._total++;
  }
  get total() { return this._total; }
  get sumaSaldos() { let s = 0, a = this.cabeza; while (a) { s += a.saldo; a = a.siguiente; } return s; }
  toArray() { const arr = []; let a = this.cabeza; while (a) { arr.push(a); a = a.siguiente; } return arr; }
}

class NodoCliente {
  constructor(dpi, nit, nombre, fechaReg) {
    this.dpi = dpi; this.nit = nit; this.nombre = nombre; this.fechaReg = fechaReg;
    this.historial = new ListaHistorial();
    this.izquierdo = null; this.derecho = null;
  }
}

class BST {
  constructor() { this.raiz = null; }
  insertar(dpi, nit, nombre, fechaReg) {
    if (!this.raiz) { this.raiz = new NodoCliente(dpi, nit, nombre, fechaReg); return true; }
    return this._ins(this.raiz, dpi, nit, nombre, fechaReg);
  }
  _ins(n, dpi, nit, nombre, fechaReg) {
    if (dpi === n.dpi) return false;
    if (dpi < n.dpi) { if (!n.izquierdo) { n.izquierdo = new NodoCliente(dpi,nit,nombre,fechaReg); return true; } return this._ins(n.izquierdo,dpi,nit,nombre,fechaReg); }
    else             { if (!n.derecho)   { n.derecho   = new NodoCliente(dpi,nit,nombre,fechaReg); return true; } return this._ins(n.derecho,  dpi,nit,nombre,fechaReg); }
  }
  buscar(dpi) { return this._bus(this.raiz, dpi); }
  _bus(n, dpi) { if (!n) return null; if (dpi===n.dpi) return n; return dpi<n.dpi ? this._bus(n.izquierdo,dpi) : this._bus(n.derecho,dpi); }
  inorder() { const r=[]; this._ino(this.raiz,r); return r; }
  _ino(n,r) { if (!n) return; this._ino(n.izquierdo,r); r.push(n); this._ino(n.derecho,r); }
}

const arbol = new BST();
let nextId = 100;

const DEMO_CLIENTES = [
  ["0801197034567","5328941-8","Juan Pablo Pérez Ruiz","2024-01-10"],
  ["1502198567890","78456123-0","María Elena González Fuentes","2024-02-15"],
  ["1703198890123","98765432-1","Roberto Andrés Castillo Díaz","2024-03-08"],
  ["2901199012345","CF","Carlos Alberto López Morales","2024-04-20"],
  ["3005200123456","11223344-5","Ana Sofía Martínez Villalobos","2024-05-12"],
];
const DEMO_REGISTROS = [
  ["2901199012345","Banco Industrial",15000,3,45,"2024-11-01"],
  ["2901199012345","BAC Credomatic",8500,0,0,"2025-01-15"],
  ["2901199012345","Bantrab",3200.50,1,12,"2025-03-20"],
  ["1502198567890","Banrural",22000,6,90,"2024-08-05"],
  ["1502198567890","G&T Continental",11000,0,0,"2025-02-10"],
  ["0801197034567","Banco Promerica",5000,0,0,"2025-04-01"],
  ["3005200123456","Banco Agromercantil",700,2,20,"2025-03-15"],
  ["1703198890123","BAC Credomatic",30000,12,180,"2023-12-01"],
  ["1703198890123","Banco Industrial",18000,9,120,"2024-03-10"],
];
DEMO_CLIENTES.forEach(([d,n,nom,f]) => arbol.insertar(d,n,nom,f));
DEMO_REGISTROS.forEach(([dpi,inst,saldo,mora,dias,fecha]) => {
  const nd = arbol.buscar(dpi);
  if (nd) nd.historial.agregar(new RegistroCrediticio(nextId++,inst,saldo,mora,dias,fecha));
});

const C = {
  azulOscuro:"#0D1B2A", azulMedio:"#1B3150", azulAcento:"#1A6BAF",
  azulClaro:"#2196F3", dorado:"#C9A84C", blanco:"#F5F7FA",
  grisTexto:"#94A3B8", verde:"#10B981", rojo:"#EF4444", naranja:"#F59E0B",
};

function Toast({ msg, tipo, onClose }) {
  const color = { ok:C.verde, err:C.rojo, warn:C.naranja, info:C.azulClaro }[tipo] || C.verde;
  const icon  = { ok:"✔", err:"✖", warn:"⚠", info:"ℹ" }[tipo] || "ℹ";
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [onClose]);
  return (
    <div style={{ position:"fixed", bottom:28, right:28, zIndex:9999,
      background:C.azulMedio, border:`1px solid ${color}`, borderRadius:12,
      padding:"14px 20px", display:"flex", alignItems:"center", gap:12,
      boxShadow:"0 8px 32px rgba(0,0,0,.5)", maxWidth:380, animation:"slideIn .25s ease" }}>
      <span style={{ color, fontSize:18 }}>{icon}</span>
      <span style={{ color:C.blanco, fontSize:14 }}>{msg}</span>
      <button onClick={onClose} style={{ marginLeft:"auto", background:"none", border:"none",
        color:C.grisTexto, cursor:"pointer", fontSize:16 }}>×</button>
    </div>
  );
}

function Field({ label, hint, ...props }) {
  return (
    <div style={{ marginBottom:14 }}>
      <label style={{ display:"block", fontSize:12, fontWeight:600, color:"#CBD5E1", marginBottom:4, letterSpacing:.5 }}>{label}</label>
      {hint && <div style={{ fontSize:11, color:C.grisTexto, marginBottom:4 }}>{hint}</div>}
      <input {...props} style={{ width:"100%", padding:"9px 12px", background:"#112240",
        border:`1px solid ${C.azulAcento}`, borderRadius:8, color:C.blanco,
        fontSize:14, fontFamily:"inherit", outline:"none", boxSizing:"border-box",
        transition:"border-color .2s", ...props.style }} />
    </div>
  );
}

function Btn({ children, onClick, variant="primary", style={} }) {
  const bg = variant==="primary" ? C.azulAcento : "transparent";
  const hov = variant==="primary" ? C.azulClaro : C.azulMedio;
  const [hover, setHover] = useState(false);
  return (
    <button onClick={onClick}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{ padding:"9px 20px", background: hover ? hov : bg,
        border:`1px solid ${C.azulAcento}`, borderRadius:8, color:C.blanco,
        fontSize:13, fontWeight:600, cursor:"pointer", transition:"all .2s",
        fontFamily:"inherit", letterSpacing:.3, ...style }}>
      {children}
    </button>
  );
}

function PageHeader({ title, sub }) {
  return (
    <div style={{ marginBottom:24 }}>
      <h2 style={{ margin:0, fontSize:22, fontWeight:700, color:C.blanco, letterSpacing:-.3 }}>{title}</h2>
      {sub && <p style={{ margin:"4px 0 0", fontSize:13, color:C.grisTexto }}>{sub}</p>}
      <div style={{ height:2, background:C.dorado, borderRadius:1, marginTop:10 }} />
    </div>
  );
}

function ValidationMsg({ ok, msg }) {
  if (!msg) return null;
  return <div style={{ fontSize:11, marginTop:4, color: ok ? C.verde : C.rojo }}>
    {ok ? "✔" : "✖"} {msg}
  </div>;
}

function MetricCard({ label, value, color }) {
  return (
    <div style={{ flex:1, background:C.azulMedio, borderRadius:10, padding:"14px 16px",
      border:`1px solid rgba(255,255,255,.06)` }}>
      <div style={{ fontSize:11, color:C.grisTexto, marginBottom:6, letterSpacing:.4 }}>{label}</div>
      <div style={{ fontSize:22, fontWeight:700, color }}>{value}</div>
    </div>
  );
}

function BadgeMora({ mora }) {
  const color = mora === 0 ? C.verde : mora <= 3 ? C.naranja : C.rojo;
  const label = mora === 0 ? "Al día" : `${mora} m`;
  return <span style={{ background:color+"22", color, border:`1px solid ${color}44`,
    borderRadius:4, padding:"2px 8px", fontSize:11, fontWeight:600 }}>{label}</span>;
}

function Table({ cols, rows, emptyMsg="Sin registros." }) {
  if (!rows.length) return <p style={{ color:C.grisTexto, fontSize:13, textAlign:"center", padding:24 }}>{emptyMsg}</p>;
  return (
    <div style={{ overflowX:"auto" }}>
      <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}>
        <thead>
          <tr>{cols.map(c => <th key={c.key} style={{ padding:"10px 12px", textAlign: c.right?"right":"left",
            color:C.dorado, fontWeight:600, borderBottom:`1px solid ${C.azulAcento}44`,
            whiteSpace:"nowrap", fontSize:12, letterSpacing:.5 }}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} style={{ background: i%2===0?"transparent":"rgba(255,255,255,.02)" }}>
              {cols.map(c => <td key={c.key} style={{ padding:"9px 12px",
                borderBottom:`1px solid rgba(255,255,255,.05)`,
                textAlign: c.right?"right":"left", color: row._color?.[c.key] || C.blanco,
                whiteSpace: c.nowrap?"nowrap":"normal" }}>{row[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Dashboard({ version }) {
  const nodos = arbol.inorder();
  const totalReg  = nodos.reduce((s,n) => s + n.historial.total, 0);
  const totalDeuda= nodos.reduce((s,n) => s + n.historial.sumaSaldos, 0);
  const enMora    = nodos.reduce((s,n) => s + n.historial.toArray().filter(r=>r.alturaMora>0).length, 0);
  const raiz = arbol.raiz;
  return (
    <div>
      <PageHeader title="Dashboard" sub="Resumen del sistema crediticio nacional" />
      <div style={{ display:"flex", gap:12, marginBottom:20, flexWrap:"wrap" }}>
        <MetricCard label="👥 Clientes"   value={nodos.length}            color={C.azulClaro} />
        <MetricCard label="📄 Registros"  value={totalReg}                color={C.dorado} />
        <MetricCard label="💵 Deuda Total" value={fmtQ(totalDeuda)}       color={C.verde} />
        <MetricCard label="⚠ En Mora"     value={enMora}                  color={C.rojo} />
      </div>
      <div style={{ background:C.azulMedio, borderRadius:12, padding:"16px 20px",
        border:`1px solid rgba(255,255,255,.06)` }}>
        <div style={{ fontSize:13, fontWeight:600, color:C.dorado, marginBottom:10, letterSpacing:.4 }}>
          ÁRBOL BINARIO DE BÚSQUEDA (BST)
        </div>
        {raiz ? (
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, fontSize:13, color:"#CBD5E1" }}>
            <div>Raíz del árbol</div>        <div style={{ color:C.blanco }}>{raiz.nombre}</div>
            <div>Nodo menor (In-Order)</div> <div style={{ color:C.blanco }}>{nodos[0]?.nombre}</div>
            <div>Nodo mayor (In-Order)</div> <div style={{ color:C.blanco }}>{nodos[nodos.length-1]?.nombre}</div>
            <div>Total nodos</div>           <div style={{ color:C.blanco }}>{nodos.length}</div>
          </div>
        ) : <p style={{ color:C.grisTexto, margin:0 }}>El árbol está vacío.</p>}
      </div>
    </div>
  );
}

function RegistrarCliente({ toast, refresh }) {
  const [dpi, setDpi]       = useState("");
  const [nit, setNit]       = useState("");
  const [nombre, setNombre] = useState("");
  const dpiClean = dpi.replace(/\s|-/g,"");
  const [dpiOk, dpiMsg] = dpiClean.length > 0 ? validarDPI(dpi) : [null,""];
  const [nitOk, nitMsg] = nit.length > 0 ? validarNIT(nit) : [null,""];
  const registrar = () => {
    const [od, md] = validarDPI(dpi); if (!od) { toast(md,"err"); return; }
    const [on, mn] = validarNIT(nit); if (!on) { toast(mn,"err"); return; }
    if (!nombre.trim()) { toast("El nombre no puede estar vacío.","err"); return; }
    if (arbol.buscar(dpiClean)) { toast(`DPI ${fmtDPI(dpiClean)} ya está registrado.`,"warn"); return; }
    arbol.insertar(dpiClean, fmtNIT(nit), nombre.trim(), new Date().toISOString().slice(0,10));
    toast(`Cliente '${nombre.trim()}' registrado exitosamente.`,"ok");
    setDpi(""); setNit(""); setNombre(""); refresh();
  };
  return (
    <div>
      <PageHeader title="Registrar Nuevo Cliente" sub="El DPI es la clave de búsqueda del árbol BST." />
      <div style={{ background:C.azulMedio, borderRadius:14, padding:"24px 28px", maxWidth:520 }}>
        <Field label="DPI (CUI)" placeholder="2901 19901 2345" value={dpi} onChange={e=>setDpi(e.target.value)} />
        <ValidationMsg ok={dpiOk} msg={dpiMsg} />
        <div style={{ marginTop:10 }}>
          <Field label="NIT" placeholder="12345678-9 o CF" value={nit} onChange={e=>setNit(e.target.value)} />
          <ValidationMsg ok={nitOk} msg={nitMsg} />
        </div>
        <div style={{ marginTop:10 }}>
          <Field label="Nombre Completo" value={nombre} onChange={e=>setNombre(e.target.value)} />
        </div>
        <Btn onClick={registrar} style={{ marginTop:20, width:"100%" }}>Registrar Cliente</Btn>
      </div>
    </div>
  );
}

function AgregarHistorial({ toast, refresh }) {
  const [dpiSearch, setDpiSearch] = useState("");
  const [nodoActual, setNodoActual] = useState(null);
  const [inst, setInst]   = useState("");
  const [saldo, setSaldo] = useState("");
  const [mora, setMora]   = useState("0");
  const [dias, setDias]   = useState("0");
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0,10));
  const buscar = () => {
    const [ok, msg] = validarDPI(dpiSearch);
    if (!ok) { toast(msg, "err"); setNodoActual(null); return; }
    const nd = arbol.buscar(dpiSearch.replace(/\s|-/g,""));
    if (!nd) { toast("DPI no encontrado.", "err"); setNodoActual(null); }
    else { setNodoActual(nd); }
  };
  const agregar = () => {
    if (!nodoActual) { toast("Busque un cliente.", "warn"); return; }
    const s = parseFloat(saldo), m = parseInt(mora), d = parseInt(dias);
    const reg = new RegistroCrediticio(nextId++, inst.trim(), s, m, d, fecha);
    nodoActual.historial.agregar(reg);
    toast(`Registro agregado a '${nodoActual.nombre}'.`, "ok");
    setInst(""); setSaldo(""); setMora("0"); setDias("0");
    setNodoActual({...nodoActual}); refresh();
  };
  return (
    <div>
      <PageHeader title="Agregar Registro" />
      <div style={{ background:C.azulMedio, borderRadius:14, padding:"20px 24px" }}>
        <div style={{ display:"flex", gap:10, alignItems:"flex-end", marginBottom:16 }}>
          <Field label="DPI del Cliente" value={dpiSearch} onChange={e=>setDpiSearch(e.target.value)} />
          <Btn onClick={buscar} style={{ marginBottom:14 }}>Buscar</Btn>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"0 24px" }}>
          <Field label="Institución" value={inst} onChange={e=>setInst(e.target.value)} />
          <Field label="Saldo (Q)" type="number" value={saldo} onChange={e=>setSaldo(e.target.value)} />
          <Field label="Mora (meses)" type="number" value={mora} onChange={e=>setMora(e.target.value)} />
          <Field label="Días Atraso" type="number" value={dias} onChange={e=>setDias(e.target.value)} />
        </div>
        <Btn onClick={agregar} style={{ marginTop:8, width:"100%" }}>Agregar Registro</Btn>
      </div>
    </div>
  );
}

function BuscarCliente() {
  const [dpi, setDpi] = useState("");
  const [nodo, setNodo] = useState(null);
  const buscar = () => setNodo(arbol.buscar(dpi.replace(/\s|-/g,"")) || null);
  const regs = nodo?.historial.toArray() || [];
  return (
    <div>
      <PageHeader title="Búsqueda" />
      <div style={{ display:"flex", gap:10, marginBottom:20 }}>
        <input placeholder="DPI..." value={dpi} onChange={e=>setDpi(e.target.value)} style={{ flex:1, padding:10, background:"#112240", color:C.blanco, border:`1px solid ${C.azulAcento}`, borderRadius:8 }} />
        <Btn onClick={buscar}>🔍 Buscar</Btn>
      </div>
      {nodo && (
        <div style={{ background:C.azulMedio, padding:20, borderRadius:12 }}>
          <h3 style={{ color:C.blanco }}>{nodo.nombre}</h3>
          <p style={{ color:C.grisTexto }}>DPI: {fmtDPI(nodo.dpi)} | NIT: {nodo.nit}</p>
          <Table cols={[{key:"inst", label:"Inst."}, {key:"saldo", label:"Saldo"}]} rows={regs.map(r=>({inst:r.institucion, saldo:fmtQ(r.saldo)}))} />
        </div>
      )}
    </div>
  );
}

function InOrder() {
  const nodos = arbol.inorder();
  const rows = nodos.map((n,i)=>({ n: i+1, dpi: fmtDPI(n.dpi), nombre: n.nombre, deuda: fmtQ(n.historial.sumaSaldos) }));
  return (
    <div>
      <PageHeader title="Árbol In-Order" />
      <Table cols={[{key:"n", label:"#"}, {key:"dpi", label:"DPI"}, {key:"nombre", label:"Nombre"}, {key:"deuda", label:"Deuda"}]} rows={rows} />
    </div>
  );
}

function Deuda() {
  const [dpi, setDpi] = useState("");
  const [nodo, setNodo] = useState(null);
  const calcular = () => setNodo(arbol.buscar(dpi.replace(/\s|-/g,"")) || null);
  return (
    <div>
      <PageHeader title="Calcular Deuda" />
      <div style={{ display:"flex", gap:10, marginBottom:20 }}>
        <input value={dpi} onChange={e=>setDpi(e.target.value)} style={{ flex:1, padding:10, background:"#112240", color:C.blanco, border:`1px solid ${C.azulAcento}`, borderRadius:8 }} />
        <Btn onClick={calcular}>💰 Calcular</Btn>
      </div>
      {nodo && <MetricCard label="Deuda Total" value={fmtQ(nodo.historial.sumaSaldos)} color={C.dorado} />}
    </div>
  );
}

/* ═══════════════════════════════════════════════════
   APP PRINCIPAL (EXPORT ÚNICO)
═══════════════════════════════════════════════════ */
export default function HistorialCrediticio() {
  const [pagina, setPagina]   = useState("inicio");
  const [version, setVersion] = useState(0);
  const [toasts, setToasts]   = useState([]);
  const refresh = useCallback(() => setVersion(v => v+1), []);
  const toast   = useCallback((msg, tipo="ok") => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, tipo }]);
  }, []);
  const removeToast = useCallback((id) => setToasts(t => t.filter(x=>x.id!==id)), []);

  const renderPage = () => {
    switch(pagina) {
      case "registrar": return <RegistrarCliente toast={toast} refresh={refresh}/>;
      case "historial": return <AgregarHistorial toast={toast} refresh={refresh}/>;
      case "buscar":    return <BuscarCliente />;
      case "inorder":   return <InOrder />;
      case "deuda":     return <Deuda />;
      default:          return <Dashboard version={version}/>;
    }
  };

  const NAV = [
    { key:"inicio", label:"🏠 Inicio" },
    { key:"registrar", label:"👤 Registrar" },
    { key:"historial", label:"📄 Historial" },
    { key:"buscar", label:"🔍 Buscar" },
    { key:"inorder", label:"📋 Árbol" },
    { key:"deuda", label:"💰 Deuda" },
  ];

  return (
    <div style={{ display:"flex", height:"100vh", background:C.azulOscuro, fontFamily:"sans-serif", overflow:"hidden" }}>
      <aside style={{ width:200, background:C.azulMedio, borderRight:`1px solid ${C.azulAcento}44`, display:"flex", flexDirection:"column" }}>
        <div style={{ padding:20, color:C.dorado, fontWeight:"bold", textAlign:"center" }}>SIB GUATEMALA</div>
        <nav style={{ flex:1, padding:10 }}>
          {NAV.map(n => (
            <button key={n.key} onClick={() => setPagina(n.key)} style={{ width:"100%", padding:10, background: pagina===n.key ? C.azulAcento : "transparent", color:C.blanco, border:"none", borderRadius:8, textAlign:"left", cursor:"pointer", marginBottom:5 }}>
              {n.label}
            </button>
          ))}
        </nav>
      </aside>
      <main style={{ flex:1, padding:30, overflowY:"auto", color:C.blanco }}>
        {renderPage()}
      </main>
      <div style={{ position:"fixed", bottom:20, right:20, display:"flex", flexDirection:"column", gap:10 }}>
        {toasts.map(t => <Toast key={t.id} msg={t.msg} tipo={t.tipo} onClose={()=>removeToast(t.id)}/>)}
      </div>
    </div>
  );
}