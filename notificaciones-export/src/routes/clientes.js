const express = require('express');
const router = express.Router();
const db = require('../db/database');

// GET /api/clientes — listar todos
router.get('/', (req, res) => {
  const clientes = db.getClientes();
  res.json({ ok: true, data: clientes, total: clientes.length });
});

// GET /api/clientes/:id — obtener uno
router.get('/:id', (req, res) => {
  const cliente = db.getClienteById(req.params.id);
  if (!cliente) return res.status(404).json({ ok: false, error: 'Cliente no encontrado' });
  res.json({ ok: true, data: cliente });
});

// POST /api/clientes — crear
router.post('/', (req, res) => {
  const { nombre, telefono, saldo, fecha_factura } = req.body;

  if (!nombre || !telefono || saldo === undefined || !fecha_factura) {
    return res.status(400).json({
      ok: false,
      error: 'Campos requeridos: nombre, telefono, saldo, fecha_factura'
    });
  }

  const nuevo = db.addCliente({
    nombre,
    telefono,
    saldo: parseFloat(saldo),
    fecha_factura,
    activo: req.body.activo !== false
  });

  res.status(201).json({ ok: true, data: nuevo });
});

// PUT /api/clientes/:id — actualizar
router.put('/:id', (req, res) => {
  const actualizado = db.updateCliente(req.params.id, req.body);
  if (!actualizado) return res.status(404).json({ ok: false, error: 'Cliente no encontrado' });
  res.json({ ok: true, data: actualizado });
});

// DELETE /api/clientes/:id — eliminar
router.delete('/:id', (req, res) => {
  const eliminado = db.deleteCliente(req.params.id);
  if (!eliminado) return res.status(404).json({ ok: false, error: 'Cliente no encontrado' });
  res.json({ ok: true, message: 'Cliente eliminado' });
});

// POST /api/clientes/importar-crm — simula importación desde CRM
router.post('/importar/crm', (req, res) => {
  /**
   * PUNTO DE INTEGRACIÓN CRM
   * ─────────────────────────────────────────────────────────────────────
   * Aquí se conectaría al CRM real. Opciones comunes:
   *   - REST API del CRM: axios.get(CRM_URL, { headers: { Authorization: ... } })
   *   - Base de datos directa: mysql2/pg query
   *   - Archivo CSV/Excel exportado del CRM
   *
   * Por ahora se acepta un array de clientes en el body como simulación,
   * o se generan datos de ejemplo si el body está vacío.
   * ─────────────────────────────────────────────────────────────────────
   */
  let clientesCRM = req.body.clientes;

  if (!clientesCRM || clientesCRM.length === 0) {
    // Datos simulados de ejemplo (como si vinieran del CRM)
    clientesCRM = [
      {
        nombre: "Roberto Castillo",
        telefono: "50244445555",
        saldo: 200,
        fecha_factura: new Date().toISOString().split('T')[0],
        origen: "crm"
      },
      {
        nombre: "Ana García",
        telefono: "50266667777",
        saldo: 125,
        fecha_factura: new Date().toISOString().split('T')[0],
        origen: "crm"
      }
    ];
  }

  const importados = db.importarDesdeCRM(clientesCRM);
  res.json({ ok: true, importados, message: `${importados} clientes importados del CRM` });
});

module.exports = router;
