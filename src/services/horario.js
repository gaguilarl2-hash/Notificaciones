const cron = require('node-cron');
const db = require('../db/database');
const { enviarMensaje } = require('./whatsapp');

let tareasActivas = [];

/**
 * Ejecuta el envío de recordatorios a clientes con saldo pendiente
 */
async function ejecutarEnvios() {
  const clientes = db.getClientes();
  const hoy = new Date().toISOString().split('T')[0];

  console.log(`[Scheduler] ${new Date().toLocaleString()} — Revisando clientes...`);

  const pendientes = clientes.filter(c =>
    c.activo &&
    c.saldo > 0 &&
    c.fecha_factura <= hoy
  );

  console.log(`[Scheduler] ${pendientes.length} clientes con saldo pendiente`);

  for (const cliente of pendientes) {
    const result = await enviarMensaje(cliente);
    console.log(`[Scheduler] ${cliente.nombre} → ${result.estado}`);
  }

  return pendientes.length;
}

/**
 * Convierte "HH:MM" a expresión cron
 */
function timeToCron(horaStr) {
  const [h, m] = horaStr.split(':');
  return `${parseInt(m)} ${parseInt(h)} * * *`;
}

/**
 * Registra las tareas cron según los horarios configurados
 */
function iniciarScheduler() {
  // Limpiar tareas previas
  tareasActivas.forEach(t => t.stop());
  tareasActivas = [];

  const config = db.getConfig();
  const horarios = config.horarios || [];

  horarios.forEach(hora => {
    const expresion = timeToCron(hora);
    try {
      const tarea = cron.schedule(expresion, () => {
        console.log(`[Scheduler] Disparando horario ${hora}`);
        ejecutarEnvios();
      });
      tareasActivas.push(tarea);
      console.log(`[Scheduler] Horario registrado: ${hora} → cron: "${expresion}"`);
    } catch (e) {
      console.error(`[Scheduler] Error registrando horario ${hora}:`, e.message);
    }
  });

  console.log(`[Scheduler] ${tareasActivas.length} horario(s) activo(s)`);
}

/**
 * Recarga el scheduler (se llama al cambiar configuración)
 */
function recargarScheduler() {
  console.log('[Scheduler] Recargando horarios...');
  iniciarScheduler();
}

module.exports = { iniciarScheduler, recargarScheduler, ejecutarEnvios };
