const axios = require('axios');
const db = require('../db/database');

/**
 * Reemplaza variables en la plantilla del mensaje
 */
function buildMensaje(plantilla, cliente) {
  return plantilla
    .replace(/{nombre}/g, cliente.nombre)
    .replace(/{saldo}/g, cliente.saldo)
    .replace(/{fecha}/g, cliente.fecha_factura)
    .replace(/{telefono}/g, cliente.telefono);
}

/**
 * Envía un mensaje real via WhatsApp Business API (Meta)
 * Documentación: https://developers.facebook.com/docs/whatsapp/cloud-api/messages
 */
async function enviarWhatsAppReal(telefono, mensaje, config) {
  const url = `https://graph.facebook.com/v18.0/${config.whatsapp_phone_id}/messages`;

  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: telefono,
    type: "text",
    text: {
      preview_url: false,
      body: mensaje
    }
  };

  const response = await axios.post(url, payload, {
    headers: {
      'Authorization': `Bearer ${config.whatsapp_token}`,
      'Content-Type': 'application/json'
    }
  });

  return response.data;
}

/**
 * Simula el envío en modo demo (sin credenciales reales)
 */
async function enviarDemo(telefono, mensaje) {
  // Simula latencia de red
  await new Promise(r => setTimeout(r, 200));
  console.log(`[DEMO] WhatsApp → ${telefono}: ${mensaje}`);
  return { success: true, demo: true, message_id: `demo_${Date.now()}` };
}

/**
 * Función principal de envío
 */
async function enviarMensaje(cliente) {
  const config = db.getConfig();
  const mensaje = buildMensaje(config.mensaje_plantilla, cliente);

  let resultado;
  let estado = 'enviado';
  let error = null;

  try {
    if (config.modo_demo || !config.whatsapp_token || !config.whatsapp_phone_id) {
      resultado = await enviarDemo(cliente.telefono, mensaje);
    } else {
      resultado = await enviarWhatsAppReal(cliente.telefono, mensaje, config);
    }
  } catch (err) {
    estado = 'error';
    error = err.response?.data?.error?.message || err.message;
    resultado = { success: false };
  }

  // Guardar log
  db.addLog({
    cliente_id: cliente.id,
    cliente_nombre: cliente.nombre,
    telefono: cliente.telefono,
    mensaje,
    estado,
    error,
    demo: config.modo_demo
  });

  return { estado, resultado, mensaje };
}

/**
 * Procesa respuesta entrante de WhatsApp (webhook)
 * El cliente puede responder STOP para darse de baja
 */
function procesarRespuesta(telefono, texto) {
  const msg = (texto || '').trim().toUpperCase();

  if (msg === 'STOP' || msg === 'CANCELAR' || msg === 'NO') {
    db.optOutCliente(telefono);
    db.addLog({
      cliente_nombre: 'opt-out',
      telefono,
      mensaje: texto,
      estado: 'opt-out'
    });
    return { accion: 'opt-out', mensaje: 'Cliente dado de baja' };
  }

  if (msg === 'AYUDA' || msg === 'HELP') {
    return { accion: 'ayuda', mensaje: 'Información de ayuda enviada' };
  }

  return { accion: 'ninguna' };
}

module.exports = { enviarMensaje, procesarRespuesta, buildMensaje };
