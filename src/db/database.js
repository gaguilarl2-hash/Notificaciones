const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../../data/db.json');

const defaultData = {
  clientes: [
    {
      id: 1,
      nombre: "Juan Pérez",
      telefono: "50212345678",
      saldo: 150,
      fecha_factura: "2026-05-21",
      activo: true,
      origen: "manual"
    },
    {
      id: 2,
      nombre: "María López",
      telefono: "50287654321",
      saldo: 75,
      fecha_factura: "2026-05-22",
      activo: true,
      origen: "manual"
    },
    {
      id: 3,
      nombre: "Carlos Méndez",
      telefono: "50255551234",
      saldo: 0,
      fecha_factura: "2026-05-20",
      activo: true,
      origen: "crm"
    }
  ],
  config: {
    mensaje_plantilla: "Hola {nombre}, te recordamos que tienes un saldo pendiente de Q{saldo} con vencimiento el {fecha}. Para más info responde AYUDA. Para no recibir más mensajes responde STOP.",
    horarios: ["09:00", "14:00"],
    whatsapp_token: "",
    whatsapp_phone_id: "",
    modo_demo: true
  },
  logs: []
};

function ensureDb() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(defaultData, null, 2));
  }
}

function read() {
  ensureDb();
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function write(data) {
  ensureDb();
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// ---- CLIENTES ----
function getClientes() {
  return read().clientes;
}

function getClienteById(id) {
  return read().clientes.find(c => c.id === parseInt(id));
}

function addCliente(cliente) {
  const db = read();
  const newId = db.clientes.length > 0 ? Math.max(...db.clientes.map(c => c.id)) + 1 : 1;
  const nuevo = { id: newId, activo: true, origen: 'manual', ...cliente };
  db.clientes.push(nuevo);
  write(db);
  return nuevo;
}

function updateCliente(id, datos) {
  const db = read();
  const idx = db.clientes.findIndex(c => c.id === parseInt(id));
  if (idx === -1) return null;
  db.clientes[idx] = { ...db.clientes[idx], ...datos };
  write(db);
  return db.clientes[idx];
}

function deleteCliente(id) {
  const db = read();
  const idx = db.clientes.findIndex(c => c.id === parseInt(id));
  if (idx === -1) return false;
  db.clientes.splice(idx, 1);
  write(db);
  return true;
}

function optOutCliente(telefono) {
  const db = read();
  const idx = db.clientes.findIndex(c => c.telefono === telefono);
  if (idx !== -1) {
    db.clientes[idx].activo = false;
    write(db);
  }
}

// ---- CONFIG ----
function getConfig() {
  return read().config;
}

function updateConfig(nuevaConfig) {
  const db = read();
  db.config = { ...db.config, ...nuevaConfig };
  write(db);
  return db.config;
}

// ---- LOGS ----
function addLog(entry) {
  const db = read();
  const log = {
    id: Date.now(),
    timestamp: new Date().toISOString(),
    ...entry
  };
  db.logs.unshift(log);
  if (db.logs.length > 200) db.logs = db.logs.slice(0, 200);
  write(db);
  return log;
}

function getLogs(limit = 50) {
  return read().logs.slice(0, limit);
}

// ---- CRM IMPORT (simulado) ----
function importarDesdeCRM(clientesCRM) {
  const db = read();
  let importados = 0;
  clientesCRM.forEach(c => {
    const existe = db.clientes.find(x => x.telefono === c.telefono);
    if (!existe) {
      const newId = db.clientes.length > 0 ? Math.max(...db.clientes.map(x => x.id)) + 1 : 1;
      db.clientes.push({ id: newId, activo: true, origen: 'crm', ...c });
      importados++;
    }
  });
  write(db);
  return importados;
}

module.exports = {
  getClientes, getClienteById, addCliente, updateCliente, deleteCliente, optOutCliente,
  getConfig, updateConfig,
  addLog, getLogs,
  importarDesdeCRM
};
