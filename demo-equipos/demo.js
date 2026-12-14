/* Groma Build · demo de equipos y conduces (datos de ejemplo) */
{
/* ---------------- datos de ejemplo ---------------- */
const EQUIPOS = [
  { id: 'EQ-01', tipo: 'Camión cisterna', placa: 'L-000101', obra: 'Obra Norte · áreas verdes', tarifa: 1500 },
  { id: 'EQ-02', tipo: 'Retroexcavadora', placa: 'RT-0207', obra: 'Obra Sur · zanjas', tarifa: 2200 },
  { id: 'EQ-03', tipo: 'Telehandler', placa: 'TH-0315', obra: 'Obra Norte · casas 10 a 14', tarifa: 2500 },
]
const CLIENTE = 'Cliente principal'
const hoy = new Date()
const diaTxt = (offset) => { const d = new Date(hoy); d.setDate(d.getDate() + offset); return d.toLocaleDateString('es-DO', { day: '2-digit', month: '2-digit', year: 'numeric' }) }
const eq = (id) => EQUIPOS.find((e) => e.id === id)

let reloj = 7 * 60 + 55          // minutos desde medianoche
let vel = 1
let folio = 2051
const jornadas = [
  { id: 'j1', eq: 'EQ-02', op: 'Luis Mota', dia: 0, ev: [{ t: 'inicio', m: 7 * 60 + 30 }], obs: '', ajustes: [], firma: null },
  { id: 'j2', eq: 'EQ-03', op: 'Ramón Díaz', dia: -1, ev: [{ t: 'inicio', m: 7 * 60 }, { t: 'pausa', m: 12 * 60, motivo: 'Almuerzo' }, { t: 'reanuda', m: 13 * 60 }, { t: 'fin', m: 15 * 60 + 30 }], obs: 'Movimiento de bloques a las casas 12 y 13', ajustes: [], firma: null },
  { id: 'j3', eq: 'EQ-01', op: 'Juan Pérez', dia: -2, ev: [{ t: 'inicio', m: 8 * 60 }, { t: 'pausa', m: 12 * 60, motivo: 'Almuerzo' }, { t: 'reanuda', m: 13 * 60 }, { t: 'fin', m: 17 * 60 }], obs: 'Riego de agua en áreas verdes', ajustes: [], firma: { nombre: 'Pedro Gómez', img: null, cuando: diaTxt(-2) + ', 5:10 p. m.' }, folio: 2049 },
]
let mia = null                   // jornada del operador de la demo
let seleccionConduce = 'j2'
let papelSel = 'p1'

/* ---------------- utilidades ---------------- */
const $ = (s) => document.querySelector(s)
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const hhmm = (m) => { m = Math.max(0, Math.round(m)); const h = Math.floor(m / 60), mi = m % 60; const ap = h >= 12 ? 'p. m.' : 'a. m.'; const h12 = ((h + 11) % 12) + 1; return `${h12}:${String(mi).padStart(2, '0')} ${ap}` }
const dur = (m) => { m = Math.max(0, Math.round(m)); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` }
const horasDec = (m) => (Math.round(m / 60 * 100) / 100).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const rd = (n) => 'RD$' + Math.round(n).toLocaleString('es-DO')

function calc(j) {
  const ini = j.ev.find((e) => e.t === 'inicio')?.m
  const fin = j.ev.find((e) => e.t === 'fin')?.m
  const ahora = j.dia === 0 ? reloj : (fin ?? ini)
  let pausas = 0, enPausa = null
  const tramos = []
  let desde = ini
  for (const e of j.ev) {
    if (e.t === 'pausa') { enPausa = e; tramos.push([desde, e.m]) }
    if (e.t === 'reanuda' && enPausa) { pausas += e.m - enPausa.m; enPausa = null; desde = e.m }
    if (e.t === 'fin') tramos.push([desde, e.m])
  }
  if (enPausa) pausas += (fin ?? ahora) - enPausa.m
  const finCalc = fin ?? ahora
  let trabajado = ini == null ? 0 : finCalc - ini - pausas
  const ajuste = j.ajustes.at(-1)
  if (ajuste) trabajado = ajuste.min
  const estado = j.firma ? 'firm' : fin != null ? 'fin' : enPausa ? 'pausa' : 'trab'
  return { ini, fin, pausas, trabajado, estado, enPausa, tramos }
}
const ESTADOS = { trab: ['Trabajando', 'est-trab'], pausa: ['En pausa', 'est-pausa'], fin: ['Por firmar', 'est-fin'], firm: ['Firmado', 'est-firm'] }
const chip = (k) => `<span class="estado ${ESTADOS[k][1]}">${ESTADOS[k][0]}</span>`

function qrFalso(semilla) {
  let s = 0; for (const c of semilla) s = (s * 31 + c.charCodeAt(0)) >>> 0
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296
  const n = 21, cel = []
  const esFinder = (x, y) => [[0, 0], [14, 0], [0, 14]].some(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!esFinder(x, y) && rnd() > 0.52) cel.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`)
  const finder = ([a, b]) => `<rect x="${a}" y="${b}" width="7" height="7"/><rect x="${a + 1}" y="${b + 1}" width="5" height="5" fill="#fff"/><rect x="${a + 2}" y="${b + 2}" width="3" height="3"/>`
  return `<svg viewBox="-1 -1 23 23" aria-hidden="true"><rect x="-1" y="-1" width="23" height="23" fill="#fff"/><g fill="#0F1F33">${cel.join('')}${[[0, 0], [14, 0], [0, 14]].map(finder).join('')}</g></svg>`
}

/* ---------------- 1 · operador ---------------- */
let escaneado = null
function pintarOperador() {
  const c = $('#opCuerpo')
  if (!mia && !escaneado) {
    c.innerHTML = `<b style="font-size:17px">Escanea el código del equipo</b>
      <span class="sub">Toca un código para simular el escaneo con la cámara.</span>
      <div class="qrs">${EQUIPOS.map((e) => {
        const ocupado = jornadas.some((j) => j.dia === 0 && j.eq === e.id && !calc(j).fin)
        return `<button class="qr" type="button" data-qr="${e.id}" ${ocupado ? 'disabled title="En uso por otro operador"' : ''}>${qrFalso(e.id)}${esc(e.tipo)}</button>`
      }).join('')}</div>
      <p class="sub" style="margin:0">La retroexcavadora ya la está usando otro operador desde las 7:30 a. m.</p>`
    return
  }
  if (!mia) {
    const e = eq(escaneado)
    c.innerHTML = `<div class="eq"><span class="sub">Equipo escaneado</span><br><b>${esc(e.tipo)} · ${esc(e.placa)}</b><br><span class="sub">${esc(e.obra)}</span>
      <div class="gps">● Dentro de la obra · ubicación guardada</div></div>
      <button class="btn pri" id="iniciar" type="button">Iniciar jornada</button>
      <button class="btn sec" id="otroEq" type="button">Escanear otro equipo</button>`
    return
  }
  const k = calc(mia), e = eq(mia.eq)
  if (k.estado === 'trab' || k.estado === 'pausa') {
    c.innerHTML = `<div class="eq"><b>${esc(e.tipo)} · ${esc(e.placa)}</b><br><span class="sub">${esc(e.obra)}</span></div>
      <div class="crono"><small>Horas a cobrar hoy</small><b>${dur(k.trabajado).replace(' min', '')}</b>${chip(k.estado)}<div class="sub" style="margin-top:6px">Inicio ${hhmm(k.ini)}${k.pausas ? ' · pausas ' + dur(k.pausas) : ''}</div></div>
      ${k.estado === 'pausa'
        ? `<div class="ok" style="background:#FDF1DC;color:#8A5A12">En pausa por ${esc(k.enPausa.motivo.toLowerCase())} desde las ${hhmm(k.enPausa.m)} Este tiempo no se cobra.</div><button class="btn pri" data-acc="reanuda" type="button">Reanudar</button>`
        : `<div class="grid2"><button class="btn sec" data-acc="pausa" data-mot="Almuerzo" type="button">Almuerzo</button><button class="btn sec" data-acc="pausa" data-mot="Avería" type="button">Avería</button></div>
           <button class="btn sec" data-acc="pausa" data-mot="Espera de combustible" type="button">Espera de combustible</button>`}
      <button class="btn rojo" data-acc="terminar" type="button" ${k.estado === 'pausa' ? 'disabled' : ''}>Terminar jornada</button>`
    return
  }
  if (mia._cerrando) {
    c.innerHTML = `<b style="font-size:17px">¿Qué trabajo hiciste hoy?</b>
      <label for="obsOp">Observación para el conduce</label>
      <textarea id="obsOp" rows="3">Riego de agua en áreas verdes y jardinería</textarea>
      <button class="btn pri" id="enviarJ" type="button">Terminar y enviar</button>`
    return
  }
  c.innerHTML = `<div class="ok">Jornada enviada al encargado ✓</div>
    <table class="res"><tr><td>Equipo</td><td>${esc(e.tipo)}</td></tr><tr><td>Inicio</td><td>${hhmm(k.ini)}</td></tr><tr><td>Fin</td><td>${hhmm(k.fin)}</td></tr><tr><td>Pausas</td><td>${dur(k.pausas)}</td></tr><tr><td>Horas a cobrar</td><td>${horasDec(k.trabajado)} h</td></tr></table>
    <span class="sub">Observación: ${esc(mia.obs)}</span>
    <button class="btn osc" data-ir="supervisor" type="button">Ver el conduce que se generó</button>`
}
$('#opCuerpo').addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b || b.disabled) return
  if (b.dataset.qr) { escaneado = b.dataset.qr; pintarOperador(); return }
  if (b.id === 'otroEq') { escaneado = null; pintarOperador(); return }
  if (b.id === 'iniciar') {
    mia = { id: 'j0', eq: escaneado, op: 'Juan Pérez', dia: 0, ev: [{ t: 'inicio', m: reloj }], obs: '', ajustes: [], firma: null }
    jornadas.unshift(mia); seleccionConduce = 'j0'; todo(); return
  }
  if (b.dataset.acc === 'pausa') mia.ev.push({ t: 'pausa', m: reloj, motivo: b.dataset.mot })
  if (b.dataset.acc === 'reanuda') mia.ev.push({ t: 'reanuda', m: reloj })
  if (b.dataset.acc === 'terminar') { mia.ev.push({ t: 'fin', m: reloj }); mia._cerrando = true }
  if (b.id === 'enviarJ') { mia.obs = $('#obsOp').value.trim() || 'Sin observación'; mia._cerrando = false }
  if (b.dataset.ir) { ir(b.dataset.ir); return }
  todo()
})

/* ---------------- 2 · encargado ---------------- */
let ajustando = null
function pintarEncargado() {
  const hoyJ = jornadas.filter((j) => j.dia === 0)
  const activos = hoyJ.filter((j) => ['trab', 'pausa'].includes(calc(j).estado)).length
  const porFirmar = jornadas.filter((j) => calc(j).estado === 'fin').length
  const horasHoy = hoyJ.reduce((s, j) => s + calc(j).trabajado, 0)
  $('#kpis').innerHTML = [['Equipos trabajando ahora', activos], ['Horas a cobrar hoy', horasDec(horasHoy)], ['Conduces por firmar', porFirmar]]
    .map(([a, b]) => `<div class="kpi"><small>${a}</small><b>${b}</b></div>`).join('')
  $('#tJornadas tbody').innerHTML = jornadas.map((j) => {
    const k = calc(j), e = eq(j.eq), aj = j.ajustes.at(-1)
    return `<tr><td><b>${esc(e.tipo)}</b><div class="sub">${esc(e.placa)} · ${esc(e.obra)}</div></td><td>${esc(j.op)}</td><td>${j.dia === 0 ? 'Hoy' : diaTxt(j.dia)}</td>
      <td class="n">${hhmm(k.ini)}</td><td class="n">${k.fin != null ? hhmm(k.fin) : '—'}</td><td class="n">${k.pausas ? dur(k.pausas) : '—'}</td>
      <td class="n"><b>${horasDec(k.trabajado)} h</b>${aj ? `<div class="audit">Ajustado: ${esc(aj.motivo)}</div>` : ''}</td><td>${chip(k.estado)}</td>
      <td class="acc">${k.estado === 'fin' ? `<button class="mini" data-aj="${j.id}" type="button">Ajustar</button><button class="mini teal" data-con="${j.id}" type="button">Conduce</button>` : k.estado === 'firm' ? `<button class="mini" data-con="${j.id}" type="button">Ver conduce</button>` : '<span class="sub">En curso</span>'}</td></tr>`
  }).join('')
  if (ajustando) {
    const j = jornadas.find((x) => x.id === ajustando), k = calc(j)
    $('#cajaAjuste').innerHTML = `<div class="ajuste"><b>Ajustar las horas de ${esc(eq(j.eq).tipo)} · ${esc(j.op)}</b>
      <div class="fila"><div><label for="ajH">Horas a cobrar</label><input type="number" id="ajH" step="0.25" min="0" value="${(k.trabajado / 60).toFixed(2)}"></div>
      <div><label for="ajM">Motivo (obligatorio)</label><input type="text" id="ajM" placeholder="Ej. el supervisor reportó 30 min de espera por material"></div></div>
      <div class="grid2"><button class="btn sec" id="ajCancel" type="button">Cancelar</button><button class="btn pri" id="ajOk" type="button">Guardar ajuste</button></div><div id="ajErr" class="sub"></div></div>`
  } else $('#cajaAjuste').innerHTML = ''
}
document.querySelector('#v-encargado').addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return
  if (b.dataset.aj) { ajustando = b.dataset.aj; pintarEncargado(); $('#ajM').focus(); return }
  if (b.dataset.con) { seleccionConduce = b.dataset.con; ir('supervisor'); return }
  if (b.id === 'ajCancel') { ajustando = null; pintarEncargado(); return }
  if (b.id === 'ajOk') {
    const h = parseFloat($('#ajH').value), m = $('#ajM').value.trim()
    if (!(h >= 0) || !m) { $('#ajErr').textContent = 'Escribe las horas y el motivo del ajuste.'; return }
    jornadas.find((x) => x.id === ajustando).ajustes.push({ min: Math.round(h * 60), motivo: m, por: 'Encargado', cuando: hhmm(reloj) })
    ajustando = null; todo()
  }
})

/* ---------------- 3 · supervisor ---------------- */
function conduceHTML(j, opciones = {}) {
  const k = calc(j), e = eq(j.eq)
  const filas = (k.tramos.length ? k.tramos : [[k.ini, k.fin]]).map(([a, b], i, arr) => `<tr><td>${hhmm(a)}</td><td>${hhmm(b)}</td><td>${i === arr.length - 1 ? horasDec(k.trabajado) + ' h' : ''}</td></tr>`)
  while (filas.length < 4) filas.push('<tr><td></td><td></td><td></td></tr>')
  const f = j.firma
  return `<div class="papel">
    <div style="display:flex;justify-content:space-between;align-items:end;gap:12px;margin-bottom:12px"><b style="font-size:13px;color:var(--muted)">${esc(CLIENTE)}<br>formato del cliente</b><span style="font-size:14px;text-align:right"><span class="folio">N.º ${String(j.folio ?? folio).padStart(6, '0')}</span><br><b>Fecha:</b> ${j.dia === 0 ? diaTxt(0) : diaTxt(j.dia)}</span></div>
    <h4>REPORTE DIARIO DE OPERACIONES DE EQUIPOS</h4>
    <div class="lin"><b>Equipo:</b><span class="val">${esc(e.tipo)} · placa ${esc(e.placa)}</span></div>
    <div class="lin"><b>Obra:</b><span class="val">${esc(e.obra)}</span></div>
    <table><thead><tr><th>Inicio</th><th>Final</th><th>Total hrs. a cobrar</th></tr></thead><tbody>${filas.join('')}</tbody></table>
    ${k.pausas ? `<div class="sub" style="margin-top:6px">Pausas no cobradas: ${dur(k.pausas)}${j.ajustes.length ? ' · ajuste del encargado: ' + esc(j.ajustes.at(-1).motivo) : ''}</div>` : ''}
    <div class="firmas"><div><div class="trazo"><span class="mano" style="font-size:22px">${esc(j.op)}</span></div><div class="cap">${esc(j.op)}<br>Operador</div></div><div><div class="trazo">${f?.img ? `<img src="${f.img}" alt="Firma del chequeador">` : f ? '<span class="mano" style="font-size:26px">~ P.G. ~</span>' : ''}</div><div class="cap">${f ? esc(f.nombre) + '<br>' : ''}Chequeador</div></div></div>
    <div class="lin"><b>Observaciones:</b><span class="val">${esc(j.obs || ' ')}</span></div>
    <div class="pie">${f ? `<div class="sello">VALIDADO<br><span style="font-size:11px">${esc(f.cuando)}</span></div>` : ''}<span style="flex:1">Generado por Groma Build con las marcas del operador (hora y ubicación).${f ? '<br>Validado por ' + esc(f.nombre) + ' · ' + esc(f.cuando) : '<br>Pendiente de la firma del chequeador.'}</span><span style="width:64px;flex:none">${qrFalso('verif-' + j.id)}</span></div>
  </div>`
}
function pintarSupervisor() {
  const lista = jornadas.filter((j) => ['fin', 'firm'].includes(calc(j).estado))
  if (!lista.find((j) => j.id === seleccionConduce)) seleccionConduce = lista[0]?.id
  $('#selJornada').innerHTML = lista.map((j) => `<button type="button" data-sel="${j.id}" aria-pressed="${j.id === seleccionConduce}">${esc(eq(j.eq).tipo)} · ${j.dia === 0 ? 'hoy' : diaTxt(j.dia)} ${calc(j).estado === 'firm' ? '✓' : ''}</button>`).join('')
  const j = jornadas.find((x) => x.id === seleccionConduce)
  $('#conduce').innerHTML = j ? conduceHTML(j) : '<p class="lead">Todavía no hay jornadas terminadas. Termina la del operador en la parte 1.</p>'
  const firmado = j && calc(j).estado === 'firm'
  $('#firmaCaja').style.display = j && !firmado ? 'grid' : 'none'
}
$('#selJornada').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) { seleccionConduce = b.dataset.sel; $('#firmaMsg').innerHTML = ''; pintarSupervisor() } })

// área de firma
const pad = $('#pad'); let ctx, trazando = false, hayTrazo = false
function prepararPad() {
  const r = pad.getBoundingClientRect(); if (!r.width) return
  const dpr = window.devicePixelRatio || 1
  pad.width = r.width * dpr; pad.height = r.height * dpr
  ctx = pad.getContext('2d'); ctx.scale(dpr, dpr); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1F3F94'
  hayTrazo = false
}
const punto = (ev) => { const r = pad.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top] }
pad.addEventListener('pointerdown', (ev) => { if (!ctx) prepararPad(); trazando = true; pad.setPointerCapture(ev.pointerId); const [x, y] = punto(ev); ctx.beginPath(); ctx.moveTo(x, y) })
pad.addEventListener('pointermove', (ev) => { if (!trazando) return; const [x, y] = punto(ev); ctx.lineTo(x, y); ctx.stroke(); hayTrazo = true })
pad.addEventListener('pointerup', () => { trazando = false })
pad.addEventListener('pointercancel', () => { trazando = false })
$('#borrarFirma').addEventListener('click', () => prepararPad())
$('#firmar').addEventListener('click', () => {
  const j = jornadas.find((x) => x.id === seleccionConduce); if (!j) return
  const nombre = $('#supNombre').value.trim()
  if (!nombre || !hayTrazo) { $('#firmaMsg').innerHTML = '<div class="alerta mal">Escribe tu nombre y firma en el recuadro.</div>'; return }
  j.folio = j.folio ?? folio++
  j.firma = { nombre, img: pad.toDataURL('image/png'), cuando: (j.dia === 0 ? diaTxt(0) : diaTxt(j.dia)) + ', ' + hhmm(reloj) }
  $('#firmaMsg').innerHTML = ''
  prepararPad(); todo()
})
$('#enlace').addEventListener('click', () => {
  $('#firmaMsg').innerHTML = '<div class="alerta bien">Simulado: al supervisor le llegaría por WhatsApp o correo un enlace de un solo uso para revisar el conduce y aprobarlo desde su teléfono.</div>'
})

/* ---------------- 4 · escanear papel ---------------- */
const PAPELES = [
  { id: 'p1', j: 'j2', titulo: 'Reporte de ayer (telehandler)', ini: '07:00 AM', fin: '03:30 PM', total: '7.5 hrs', obs: 'Movimiento de bloques', horasPapel: 7.5 },
  { id: 'p2', j: 'j3', titulo: 'Reporte de antier (camión cisterna)', ini: '08:00 AM', fin: '05:00 PM', total: '9 hrs/día', obs: 'Regó agua áreas verdes', horasPapel: 9 },
]
let leyendo = false, leido = {}
function pintarPapel() {
  $('#selPapel').innerHTML = PAPELES.map((p) => `<button type="button" data-p="${p.id}" aria-pressed="${p.id === papelSel}">${esc(p.titulo)}</button>`).join('')
  const p = PAPELES.find((x) => x.id === papelSel), j = jornadas.find((x) => x.id === p.j), e = eq(j.eq)
  $('#fotoPapel').innerHTML = `<div class="papel" style="max-width:none">
    <div style="display:flex;justify-content:space-between;align-items:end;margin-bottom:10px"><b style="font-size:13px;color:var(--muted)">${esc(CLIENTE)}</b><span><b>Fecha:</b> <span class="mano">${diaTxt(j.dia)}</span></span></div>
    <h4>REPORTE DIARIO DE OPERACIONES DE EQUIPOS</h4>
    <div class="lin"><b>Equipo:</b><span class="val mano">${esc(e.tipo.toLowerCase())} placa ${esc(e.placa)}</span></div>
    <div class="lin"><b>Obra:</b><span class="val mano">${esc(e.obra.split(' · ')[0])}</span></div>
    <table><thead><tr><th>Inicio</th><th>Final</th><th>Total hrs. a cobrar</th></tr></thead><tbody><tr><td class="mano">${p.ini}</td><td class="mano">${p.fin}</td><td class="mano">${p.total}</td></tr><tr><td></td><td></td><td></td></tr></tbody></table>
    <div class="firmas"><div><span class="mano">${esc(j.op)}</span><br>Operador</div><div><span class="mano" style="font-size:34px">~ P.G. ~</span><br>Chequeador</div></div>
    <div class="lin"><b>Observaciones:</b><span class="val mano">${esc(p.obs)}</span></div></div>`
  const r = leido[p.id]
  if (!r) {
    $('#leido').innerHTML = `<b>Foto del reporte firmado</b><p class="sub">El encargado le toma foto con la cámara de la app.</p><button class="btn pri" id="leer" type="button">${leyendo ? 'Leyendo…' : 'Leer la foto'}</button>`
    return
  }
  const k = calc(j), difer = p.horasPapel - k.trabajado / 60
  const campos = [['Fecha', diaTxt(j.dia), 99], ['Equipo', `${e.tipo} · ${e.placa}`, 96], ['Obra', e.obra.split(' · ')[0], 94], ['Inicio', p.ini, 98], ['Final', p.fin, 97], ['Total a cobrar', p.total, 91], ['Operador', j.op, 88]]
  $('#leido').innerHTML = `<b>Datos leídos de la foto</b>
    <div class="tabla"><table class="t" style="margin-top:8px"><tbody>${campos.map(([a, b, c]) => `<tr><td>${a}</td><td><b>${esc(b)}</b></td><td class="n conf">${c} % seguro</td></tr>`).join('')}</tbody></table></div>
    <div class="alerta ${Math.abs(difer) < 0.1 ? 'bien' : 'mal'}">${Math.abs(difer) < 0.1
      ? `Cuadra con las marcas del operador: ${horasDec(k.trabajado)} h (de ${hhmm(k.ini)} a ${hhmm(k.fin)}, con ${dur(k.pausas)} de pausa). La foto queda adjunta a la jornada.`
      : `No cuadra: el papel dice ${p.horasPapel} h y las marcas del operador dan ${horasDec(k.trabajado)} h (de ${hhmm(k.ini)} a ${hhmm(k.fin)}, con ${dur(k.pausas)} de almuerzo). Revisar con el supervisor antes de facturar.`}</div>
    <div class="grid2" style="margin-top:12px"><button class="btn sec" id="releer" type="button">Leer otra vez</button><button class="btn osc" type="button" id="guardarPapel">Confirmar y adjuntar</button></div><div id="papelMsg"></div>`
}
document.querySelector('#v-papel').addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return
  if (b.dataset.p) { papelSel = b.dataset.p; pintarPapel(); return }
  if (b.id === 'leer' || b.id === 'releer') {
    if (leyendo) return
    leyendo = true; delete leido[papelSel]; pintarPapel()
    const bar = $('#barrido'); bar.classList.remove('on'); void bar.offsetWidth; bar.classList.add('on')
    setTimeout(() => { leyendo = false; leido[papelSel] = true; bar.classList.remove('on'); pintarPapel() }, 1700)
  }
  if (b.id === 'guardarPapel') $('#papelMsg').innerHTML = '<div class="alerta bien">Foto adjunta a la jornada ✓ Queda como respaldo del conduce firmado.</div>'
})

/* ---------------- 5 · resumen del mes ---------------- */
// historial de ejemplo: días hábiles del mes antes de hoy, horas por equipo
function historial() {
  const filas = []
  // período de ejemplo: los 30 días anteriores a antier, para que siempre se vea lleno
  const d0 = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 32)
  let s = 7
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280
  for (let d = new Date(d0); d < new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 2); d.setDate(d.getDate() + 1)) {
    if (d.getDay() === 0) continue
    for (const e of EQUIPOS) {
      if (rnd() < 0.15) continue
      const h = d.getDay() === 6 ? 3 + Math.round(rnd() * 4) / 2 : 6 + Math.round(rnd() * 6) / 2
      filas.push({ eq: e.id, h })
    }
  }
  return filas
}
const HIST = historial()
function pintarMes() {
  const minimo = Math.max(0, parseFloat($('#minimo').value) || 0)
  const dias = [...HIST]
  for (const j of jornadas) { const k = calc(j); if (k.estado === 'firm') dias.push({ eq: j.eq, h: k.trabajado / 60 }) }
  const porEq = EQUIPOS.map((e) => {
    const ds = dias.filter((d) => d.eq === e.id)
    const h = ds.reduce((s, d) => s + Math.max(d.h, minimo), 0)
    return { e, dias: ds.length, h, total: h * e.tarifa }
  })
  const totH = porEq.reduce((s, x) => s + x.h, 0), totRD = porEq.reduce((s, x) => s + x.total, 0), max = Math.max(...porEq.map((x) => x.h), 1)
  const fmtH = (h) => (Math.round(h * 100) / 100).toLocaleString('es-DO', { maximumFractionDigits: 2 })
  $('#kpisMes').innerHTML = [['Horas firmadas · últimos 30 días', fmtH(totH)], ['Equipos trabajando', porEq.filter((x) => x.dias).length], ['Total a facturar', rd(totRD)]]
    .map(([a, b]) => `<div class="kpi"><small>${a}</small><b>${b}</b></div>`).join('')
  $('#barras').innerHTML = porEq.map((x) => `<div class="barra2"><span>${esc(x.e.tipo)}</span><div class="tr"><div style="width:${(x.h / max * 100).toFixed(1)}%"></div></div><b>${fmtH(x.h)} h</b></div>`).join('')
  $('#tMes tbody').innerHTML = porEq.map((x) => `<tr><td><b>${esc(x.e.tipo)}</b><div class="sub">${esc(x.e.placa)}</div></td><td>${esc(CLIENTE)}</td><td class="n">${x.dias}</td><td class="n">${fmtH(x.h)}</td><td class="n">${rd(x.e.tarifa)}</td><td class="n"><b>${rd(x.total)}</b></td></tr>`).join('')
}
$('#minimo').addEventListener('input', pintarMes)

/* ---------------- etiquetas de las tablas en el celular ---------------- */
const etiquetador = new MutationObserver(() => {
  for (const c of document.querySelectorAll('.stack td:not([data-l])')) {
    let i = 0, q = c; while ((q = q.previousElementSibling)) i += q.colSpan
    c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''
  }
})
etiquetador.observe(document.body, { childList: true, subtree: true })

/* ---------------- navegación, reloj y repintado ---------------- */
const VISTAS = ['operador', 'encargado', 'supervisor', 'papel', 'mes']
let vista = 'operador'
function ir(v) {
  vista = v
  for (const x of VISTAS) {
    $('#v-' + x).classList.toggle('on', x === v)
    $('#t-' + x).setAttribute('aria-selected', String(x === v))
  }
  todo()
  if (v === 'supervisor') requestAnimationFrame(prepararPad)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
document.querySelector('nav.pasos').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-v]'); if (b) ir(b.dataset.v) })

function pintarReloj() {
  $('#hora').textContent = hhmm(reloj)
  $('#horaTel').textContent = hhmm(reloj).replace(/ [ap]\. m\./, '')
}
function todo() {
  pintarReloj()
  if (vista === 'operador') pintarOperador()
  if (vista === 'encargado') pintarEncargado()
  if (vista === 'supervisor') pintarSupervisor()
  if (vista === 'papel') pintarPapel()
  if (vista === 'mes') pintarMes()
}
function avanzar(min) {
  reloj = Math.min(reloj + min, 23 * 60 + 59)
  pintarReloj()
  // solo se repintan las vistas que cambian con el tiempo, para no perder lo que se escribe
  if (vista === 'operador' && mia && ['trab', 'pausa'].includes(calc(mia).estado)) pintarOperador()
  if (vista === 'encargado' && !ajustando) pintarEncargado()
}
$('#velNormal').addEventListener('click', () => { vel = 1; $('#velNormal').classList.add('on'); $('#velRapida').classList.remove('on') })
$('#velRapida').addEventListener('click', () => { vel = 10; $('#velRapida').classList.add('on'); $('#velNormal').classList.remove('on') })
$('#masHora').addEventListener('click', () => avanzar(60))
setInterval(() => avanzar(vel), 1000)

todo()
}