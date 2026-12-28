import {ledger, rate} from './ledger.js'

const $ = selector => document.querySelector(selector)
const panel = $('#panel')
const confirmBox = $('#confirm')
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]))
const icon = name => `<i data-icon="${name}" aria-hidden="true"></i>`
function icons() {
  document.querySelectorAll('i[data-icon]').forEach(i => i.style.maskImage = 'url(/icons/'+i.dataset.icon+'.svg)')
}
const pad = n => String(n).padStart(2,'0')
const local = d => [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const now = () => local(new Date())
const parse = key => new Date(key+'T12:00:00')
const fullDate = key => parse(key).toLocaleDateString('id-ID',{dateStyle:'full'})
const format = n => n.toLocaleString('id-ID')
const money = n => n == null ? '–' : (n < 0 ? '−' : '')+'Rp'+format(Math.abs(n))
const percent = n => n == null ? '–' : (n<0?'−':'')+Math.abs(n).toLocaleString('id-ID',{maximumFractionDigits:2})+'%'
const plus = n => n > 0 ? '+' : ''
const color = n => n > 0 ? 'green' : n < 0 ? 'red' : ''
const result = n => plus(n)+money(n)
const signed = n => plus(n)+percent(n)
const compact = n => plus(n)+(n<0?'−':'')+'Rp'+Math.abs(n).toLocaleString('id-ID',{notation:'compact',maximumFractionDigits:1}).replace(/\s/g,'')
let month = now().slice(0,7), listView = false, state, book, dirty = false, saving = false, timer
function theme(light) {
  document.documentElement.classList.toggle('light',light)
  $('#theme').innerHTML = icon(light?'moon':'sun')
  $('#theme').ariaLabel = $('#theme').title = light?'Tema gelap':'Tema terang'
  icons()
}
theme(localStorage.theme === 'light')
$('#theme').onclick = () => {
  const light = !document.documentElement.classList.contains('light')
  localStorage.theme = light?'light':'dark'
  theme(light)
}
function shift(n) {
  const d = parse(month+'-01')
  d.setMonth(d.getMonth()+n)
  if (d.getFullYear() >= 1000 && d.getFullYear() <= 9999) month = local(d).slice(0,7)
  render()
}
$('#prev').onclick = () => shift(-1)
$('#next').onclick = () => shift(1)
$('#today').onclick = () => { month = now().slice(0,7); listView = false; render() }
$('#calendar').onclick = () => { listView = false; render() }
$('#list').onclick = () => { listView = true; render() }
$('#add').onclick = () => tradeForm(month === now().slice(0,7) ? now() : month+'-01')
$('#account').onclick = accountForm

function render() {
  book = ledger(state)
  $('#account').disabled = false
  $('#account span').textContent = state.account.label || 'Akun pribadi'
  $('#loading').hidden = true
  $('#dashboard').hidden = false
  $('#month').textContent = parse(month+'-01').toLocaleDateString('id-ID',{month:'long',year:'numeric'})
  $('#list').ariaPressed = String(listView)
  $('#calendar').ariaPressed = String(!listView)
  const m = book.month(month)
  $('#summary').ariaLabel = 'Saldo akun dan hasil '+$('#month').textContent
  const count = status => m.rows.filter(t => t.status === status).length
  const metric = (symbol,label,value,detail,cls='') => `<article>
    <div class="label">${icon(symbol)}${label}</div>
    <strong class="${cls}">${value}</strong><div class="detail">${detail}</div></article>`
  const breakdown = [['TP','green'],['SL','red'],['Manual','muted']].map(([s,c]) =>
    `<span><b class="dot ${c}"></b>${s} <em>${count(s)}</em></span>`).join('')
  $('#summary').innerHTML =
    metric('wallet','Saldo sekarang',money(book.current),
      state.account.capital == null ? '<button class="link" id="setup">Atur modal awal '+icon('arrow-up-right')+'</button>' : 'Modal awal '+money(state.account.capital)) +
    metric('trending-up','Net P/L',result(m.pnl),`${m.percent==null?'':'<span class="'+color(m.pnl)+'">'+signed(m.percent)+'</span> · '}${$('#month').textContent}`,color(m.pnl)) +
    metric('target','Win rate',percent(m.winRate),m.closed.length ? `${m.wins} menang dari ${m.closed.length} posisi` : 'Belum ada posisi tertutup') +
    metric('layers','Jumlah posisi',m.rows.length,`<div class="breakdown">${breakdown}</div>`)
  if ($('#setup')) $('#setup').onclick = accountForm
  $('#content').innerHTML = listView ? positions([...m.rows].reverse(),true) : calendar()
  icons()
}

function calendar() {
  const first = parse(month+'-01')
  const offset = (first.getDay()+6)%7
  const last = new Date(first.getFullYear(),first.getMonth()+1,0).getDate()
  let grid = ['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'].map(d =>
    `<div class="weekday">${d.slice(0,3)}<span>${d.slice(3)}</span></div>`).join('')
  for(let n=1-offset; n<=Math.ceil((last+offset)/7)*7-offset; n++) {
    const d = new Date(first)
    d.setDate(n)
    const key = local(d)
    const other = n<1 || n>last
    const today = key===now()
    const s = book.day(key)
    const note = state.days[key]?.note
    const active = s.rows.length && !other
    const tone = !active ? '' : s.open ? 'yellow' : color(s.pnl)
    const intensity = Math.min(38,11+Math.abs(s.percent ?? 0)*3)
    const desc = active ? `, ${signed(s.percent)}, ${result(s.pnl)}, ${s.rows.length} posisi, ${s.open} open` : ''
    grid += `<button data-day="${key}" class="cell ${other?'outside':''} ${today?'current':''} ${tone}"
      style="--heat:${intensity}%" aria-label="${fullDate(key)+desc}${note?', ada evaluasi':''}" ${today?'aria-current="date"':''}>
      <span class="date"><span>${d.getDate()}</span>${!other && note?icon('notebook-pen'):''}</span>
      ${active ? `<b>${signed(s.percent)}</b><span class="nominal">${result(s.pnl)}</span><span class="short">${compact(s.pnl)}</span>
      <small>${s.rows.length} posisi${s.open?' · '+s.open+' open':''}</small><span class="short">${s.rows.length} pos.${s.open?' · '+s.open+' open':''}</span>` : ''}
    </button>`
  }
  return `<div class="grid">${grid}</div>
    <div class="legend row"><span class="green">Profit</span><span class="red">Loss</span><span class="yellow">Open</span><span class="muted">Tanpa posisi</span></div>`
}

function positions(rows, monthly=false) {
  if (!rows.length) return `<p class="empty">Belum ada posisi ${monthly?'pada bulan':'pada tanggal'} ini.</p>`
  return rows.map(t => `<button class="position" data-edit="${t.id}">
    <span><strong>${esc(t.symbol)}</strong> <span class="${t.side==='BUY'?'green':'red'}">${t.side}</span>
    <small>${monthly?fullDate(t.date)+' · ':''}${t.opened?t.opened+' · ':''}${format(t.lot)} lot</small></span>
    <span class="${t.pnl==null?'yellow':color(t.pnl)}">${t.pnl==null?'Open':result(t.pnl)}<small>${t.pnl==null?'':t.status}</small></span>${icon('chevron-right')}</button>`).join('')
}
$('#content').onclick = e => {
  const b = e.target.closest('button')
  if (b?.dataset.day) {
    dayForm(b.dataset.day)
  } else if (b?.dataset.edit) tradeForm(null,b.dataset.edit)
}

function ask(question,text,action,callback) {
  $('#question').textContent = question
  $('#confirm p').textContent = text
  $('#yes').textContent = action
  $('#cancel').onclick = () => confirmBox.close()
  $('#yes').onclick = () => { confirmBox.close(); callback() }
  confirmBox.showModal()
}
function leave(next) {
  if (saving) return
  if (dirty) ask('Buang perubahan?', 'Perubahan terakhir belum tersimpan.', 'Buang perubahan',next)
  else next()
}
panel.oncancel = e => {e.preventDefault(); leave(()=>panel.close())}
function show(title,html,submit,back,remove) {
  dirty = false
  panel.innerHTML = `<form><div class="panelHead row"><h2 id="panelTitle">${title}</h2>
    <button type="button" class="plain square" aria-label="Tutup" id="close">${icon('x')}</button></div>
    <div class="body">${html}</div>
    <div class="foot"><div role="alert" id="error"></div><div class="row">
    ${remove?'<button aria-label="Hapus posisi" type="button" id="delete" class="square">'+icon('trash-2')+'</button>':''}
    <button type="button" id="back">${back?'Kembali':'Batal'}</button><button class="primary">Simpan</button></div></div></form>`
  icons()
  $('#close').onclick = () => leave(()=>panel.close())
  $('#back').onclick = () => leave(back || (()=>panel.close()))
  if(remove) $('#delete').onclick = remove
  const form = $('form')
  form.oninput = () => {dirty = true}
  form.onsubmit = e => {
    e.preventDefault()
    const item = Object.fromEntries(new FormData(form))
    form.querySelectorAll('input[type=number]:enabled').forEach(el => {item[el.name] = el.value==='' ? null : el.valueAsNumber})
    submit(item)
  }
  if (!panel.open) panel.showModal()
  else $('#close').focus()
  $('.body').scrollTop = 0
}
const input = (name,label,value='',type='text',attrs='') =>
  `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`
const area = (name,label,value) => `<label>${label}<textarea name="${name}" maxlength="8000" rows="3">${esc(value)}</textarea></label>`
const select = (name,label,options,value) => `<label>${label}<select name="${name}">${options.map(o => '<option '+(o===value?'selected':'')+'>'+o+'</option>').join('')}</select></label>`
function accountForm() {
  const {label,capital} = state.account
  show('Pengaturan akun',`
    ${input('label','Label akun',label,'text','maxlength="80" placeholder="Akun pribadi"')}
    ${input('capital','Modal awal (Rp)',capital,'number','min="0"')}
    <h3>Seluruh periode</h3>
    <p>Net P/L <strong class="${color(book.all.pnl)}">${result(book.all.pnl)} (${signed(book.all.percent)})</strong></p>
    <p>Persentase keseluruhan memakai modal awal. Jika akun di-reset, ubah saldo awal pada tanggal reset.</p>
    <a class="row" href="/api" download="jurnal-${now()}.json">${icon('download')} Unduh data jurnal (JSON)</a>`,
    item => save('account',item))
}
function dayForm(date) {
  const data = state.days[date] || {}
  const day = book.day(date)
  const auto = book.start(date,false)
  show(fullDate(date),`
    <div class="daily"><strong class="${color(day.pnl)}">${result(day.pnl)} (${signed(day.percent)})</strong>
    <span>${day.rows.length} posisi</span></div>
    ${positions(day.rows)}
    <button type="button" id="new">${icon('plus')} Tambah posisi</button>
    ${input('start','Saldo awal hari (Rp)',data.start,'number','placeholder="'+(auto==null?'Atur modal awal di akun':format(auto))+'"')}
    <p>Kosongkan untuk mengikuti saldo sebelumnya.</p>
    ${area('note','Evaluasi harian',data.note)}`, item => save('day',{...item,date}))
  const start = $('[name=start]')
  start.oninput = () => {
    const base = start.value === '' ? auto : start.valueAsNumber
    $('.daily strong').textContent = result(day.pnl)+' ('+signed(rate(day.pnl,base))+')'
  }
  $('#new').onclick = () => leave(()=>tradeForm(date,null,true))
  panel.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => leave(()=>tradeForm(date,b.dataset.edit,true)))
}
function tradeForm(date,id,fromDay=false) {
  const t = state.trades[id] || {date}
  const num = (name,label,required=false) => input(name,label,t[name],'number','step="any" min="0" '+(required?'required':''))
  const back = fromDay ? ()=>dayForm(date) : null
  show(id?'Ubah posisi':'Tambah posisi',`
    <div class="pair">
    ${input('date','Tanggal',t.date,'date','required min="1000-01-01" max="9999-12-31"')}
    ${input('symbol','Simbol',t.symbol,'text','required pattern=".*\\S.*" maxlength="32"')}
    ${select('side','Arah',['BUY','SELL'],t.side)}
    ${num('lot','Lot',true)}
    ${num('entry','Harga entry',true)}
    ${input('opened','Jam buka',t.opened,'time')}
    ${num('sl','Harga SL')}${num('tp','Harga TP')}
    ${input('ticket','Nomor tiket',t.ticket,'text','maxlength="80"')}
    ${select('status','Status',['Open','TP','SL','Manual'],t.status)}
    </div>
    <fieldset class="pair">
    ${num('exit','Harga exit')}${input('closed','Jam tutup',t.closed,'time')}
    ${input('pnl','Profit/loss (Rp)',t.pnl,'number','required placeholder="Gunakan angka negatif untuk loss"')}
    </fieldset>
    ${area('reason','Alasan entry',t.reason)}${area('mistake','Kesalahan',t.mistake)}${area('review','Evaluasi posisi',t.review)}
    `,item=>save('trade',item,id,fromDay),back,id?()=>ask('Hapus posisi '+t.symbol+'?', 'Posisi ini akan dihapus dari jurnal.', 'Hapus',()=>save('delete',{date:t.date},id,fromDay)):null)
  const status = $('[name=status]')
  status.onchange = () => { $('fieldset').disabled = $('fieldset').hidden = status.value==='Open' }
  status.onchange()
  for(const name of ['entry','lot']) {
    const el = $('[name='+name+']')
    el.oninput = () => el.setCustomValidity(el.valueAsNumber<=0?'Masukkan angka lebih besar dari nol.':'')
  }
}
async function save(action,item,id,fromDay) {
  if(saving) return
  saving = true
  $('form').inert = true
  try {
    const res = await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:state.version,action,item,id})})
    if(!res.ok) {
      $('#error').textContent = res.status===409?'Jurnal berubah di tab lain. Salin perubahan lalu muat ulang halaman.':res.status===400?'Periksa isian. Batas angka 1 triliun.':'Gagal menyimpan. Periksa ruang penyimpanan dan coba lagi.'
      return
    }
    state = await res.json()
    dirty = false
    if (item.date) month = item.date.slice(0,7)
    const trigger = document.activeElement
    render()
    if(fromDay) dayForm(item.date)
    else {
      panel.close()
      if (document.activeElement === document.body || document.activeElement === trigger) {
        const target = item.date ? $('[data-day="'+item.date+'"]') || $('[data-edit="'+id+'"]') || $('#add') : $('#account')
        target.focus({preventScroll:true})
      }
    }
    clearTimeout(timer)
    $('#toast').textContent = action==='delete'?'Posisi dihapus':'Tersimpan'
    timer = setTimeout(()=>$('#toast').textContent='',2200)
  } catch {
    $('#error').textContent = 'Koneksi terputus. Periksa server lokal dan coba lagi.'
  } finally {
    saving = false
    $('form').inert = false
  }
}
async function load() {
  try {
    const res = await fetch('/api')
    if(!res.ok) throw Error()
    state = await res.json()
    render()
  } catch {
    $('#loading').innerHTML = 'Jurnal tidak bisa dimuat. Periksa server lokal. <button>Coba lagi</button>'
    $('#loading button').onclick = load
  }
}
load()
