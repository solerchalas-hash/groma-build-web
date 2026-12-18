// =====================================================================
//  Groma Build — Solicitud de demo desde la web
//
//  El formulario "Mira tu obra en Groma Build" llama a esta función al
//  enviarse. La función manda un correo a demo@gromabuild.com con los datos,
//  y la web sigue abriendo WhatsApp como siempre.
//
//  Variables de entorno (Vercel → proyecto de la web → Settings →
//  Environment Variables):
//    RESEND_API_KEY  clave de Resend "groma-web" (Sending access, solo gromabuild.com)
//    DEMO_PARA       (opcional) a quién llega. Por defecto: demo@gromabuild.com
//    DEMO_DESDE      (opcional) remitente. Por defecto: Groma Build <notificaciones@gromabuild.com>
// =====================================================================

const PARA = process.env.DEMO_PARA || 'demo@gromabuild.com'
const DESDE = process.env.DEMO_DESDE || 'Groma Build <notificaciones@gromabuild.com>'
const AZUL = '#0E2A47'
const VERDE = '#1FB5A6'

// Solo se aceptan envíos desde la propia web (y sus vistas previas de Vercel)
const ORIGENES = ['https://gromabuild.com', 'https://www.gromabuild.com', 'https://gromabuild.app', 'https://www.gromabuild.app']
const origenValido = (o) => !o || ORIGENES.includes(o) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(o)

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const limpiar = (s, max) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
const correoValido = (c) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c)

// 809/829/849 + 7 dígitos → enlace de WhatsApp con el código del país
function enlaceWhatsApp(tel) {
  let d = String(tel).replace(/\D/g, '')
  if (d.length === 10 && /^(809|829|849)/.test(d)) d = '1' + d
  return d.length >= 10 ? `https://wa.me/${d}` : null
}

function correoHtml({ nombre, empresa, correo, telefono, obras, pagina, fecha }) {
  const wa = enlaceWhatsApp(telefono)
  const fila = (k, v) => `<tr><td style="padding:8px 0;color:#5B6B7A;font-size:13px;width:150px;vertical-align:top">${k}</td>
    <td style="padding:8px 0;color:#14202B;font-size:15px;font-weight:600">${v}</td></tr>`
  return `<!DOCTYPE html><html><body style="margin:0;background:#F2F5F8;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2F5F8;padding:24px 12px"><tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:14px;overflow:hidden">
    <tr><td style="background:${AZUL};padding:18px 24px;color:#FFFFFF;font-size:15px;font-weight:700;letter-spacing:1px">GROMA BUILD · SOLICITUD DE DEMO</td></tr>
    <tr><td style="padding:24px 24px 6px">
      <div style="font-size:20px;font-weight:700;color:${AZUL};margin-bottom:6px">${esc(empresa || nombre)} quiere ver Groma Build</div>
      <div style="font-size:14px;color:#3F4E5C;line-height:1.5">Llegó una solicitud desde el formulario de la web. La persona también abrió WhatsApp con su mensaje. <b>Si respondes este correo, le llega directo a ella.</b></div>
    </td></tr>
    <tr><td style="padding:10px 24px"><table role="presentation" width="100%" style="border-top:1px solid #E1E7ED;padding-top:6px">
      ${fila('Nombre', esc(nombre))}
      ${fila('Empresa', esc(empresa) || '—')}
      ${fila('Correo', `<a href="mailto:${esc(correo)}" style="color:${AZUL}">${esc(correo)}</a>`)}
      ${fila('Teléfono', esc(telefono))}
      ${fila('Obras activas', esc(obras) || '—')}
      ${fila('Recibida', esc(fecha))}
      ${pagina ? fila('Desde', esc(pagina)) : ''}
    </table></td></tr>
    ${wa ? `<tr><td style="padding:12px 24px 26px">
      <a href="${wa}" style="display:inline-block;background:${VERDE};color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:9px">Escribirle por WhatsApp</a>
    </td></tr>` : ''}
    <tr><td style="padding:14px 24px;background:#F7F9FB;color:#8794A1;font-size:11.5px">Aviso automático del formulario de gromabuild.com</td></tr>
  </table></td></tr></table></body></html>`
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false })
  if (!origenValido(req.headers.origin)) return res.status(403).json({ ok: false })
  if (!process.env.RESEND_API_KEY) {
    console.error('Falta RESEND_API_KEY')
    return res.status(500).json({ ok: false })
  }

  let b = req.body || {}
  if (typeof b === 'string') { try { b = JSON.parse(b) } catch { b = {} } }

  // Trampa para robots: el campo oculto nunca lo llena una persona
  if (b.trampa || b.sitio_web) {
    console.warn('Solicitud descartada: el campo trampa llegó lleno')
    return res.status(200).json({ ok: true })
  }

  const datos = {
    nombre: limpiar(b.nombre, 80),
    empresa: limpiar(b.empresa, 100),
    correo: limpiar(b.correo, 120).toLowerCase(),
    telefono: limpiar(b.telefono, 30),
    obras: limpiar(b.obras, 30),
    pagina: limpiar(b.pagina, 200),
    fecha: new Intl.DateTimeFormat('es-DO', { timeZone: 'America/Santo_Domingo', dateStyle: 'full', timeStyle: 'short' }).format(new Date()),
  }
  if (!datos.nombre || !correoValido(datos.correo) || datos.telefono.replace(/\D/g, '').length < 7) {
    console.warn('Solicitud incompleta', { nombre: !!datos.nombre, correo: datos.correo, telefono: datos.telefono })
    return res.status(400).json({ ok: false, error: 'Faltan el nombre, el correo o el teléfono' })
  }

  const texto = [
    `Nueva solicitud de demo desde gromabuild.com`,
    `Nombre: ${datos.nombre}`,
    `Empresa: ${datos.empresa || '—'}`,
    `Correo: ${datos.correo}`,
    `Teléfono: ${datos.telefono}`,
    `Obras activas: ${datos.obras || '—'}`,
    `Recibida: ${datos.fecha}`,
  ].join('\n')

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: DESDE,
        to: [PARA],
        reply_to: datos.correo,
        subject: `Nueva solicitud de demo: ${datos.empresa || datos.nombre}`,
        html: correoHtml(datos),
        text: texto,
      }),
    })
    if (!r.ok) {
      console.error('Resend rechazó el envío', r.status, await r.text())
      return res.status(502).json({ ok: false })
    }
    console.log('Solicitud de demo enviada a', PARA, '·', datos.empresa || datos.nombre)
    return res.status(200).json({ ok: true })
  } catch (e) {
    console.error('Error al enviar', e)
    return res.status(500).json({ ok: false })
  }
}