const CENY = {
  house: 24,
  phone: "+7 700 000-00-00",
  ends: [15, 17, 19, 22],
  open: 8,
  close: 20,
  step: 40,
  lead: 30,
  days: 7,
  offset: 5,
  minutes: [40, 40, 60, 60],
  wheels: 4,
  dually: 6,
  months: 6,
  profileLimit: 45,
  bands: [13, 16, 18, 20],
  commercial: 16,
  fitting: [
    [10000, 12000, 14000, 17000],
    [12000, 13500, 16000, 19000],
    [15500, 16500, 18500, 22000],
    [16000]
  ],
  assembled: [5000, 6000, 8000, 8000],
  extraFit: 4000,
  extraSet: 2000,
  get vanFit() { return this.fitting[3][0] + (this.dually - this.wheels) * this.extraFit },
  get vanSet() { return this.assembled[3] + (this.dually - this.wheels) * this.extraSet },
  hard: 1000,
  string: 1500,
  patch: 3000,
  valve: 400,
  sensor: 1000,
  wash: 300,
  store: 12000,
  storeSet: 15000,
  torqueMin: 50,
  torqueMax: 100,
  tread: 4,
  tempMin: 5,
  tempMax: 7,
  summerFrom: 3,
  winterFrom: 9,
  mandatory: [12, 1, 2],
  noStuds: [6, 7, 8],
  change: [4, 5, 10, 11],
  widthMin: 155,
  widthMax: 315,
  widthStep: 10,
  profileMin: 30,
  profileMax: 85,
  profileStep: 5,
  inch: 25.4,
  presets: [
    [175, 70, 13],
    [185, 75, 14],
    [185, 65, 15],
    [205, 55, 16],
    [185, 75, 16],
    [215, 60, 17],
    [265, 60, 18],
    [185, 75, 16]
  ],
  defaultSize: 3,
  sizes: {
    "13": [155, "65 70 80", "65 70 80", "60 65 70 80", "60 65 70", "60 70"],
    "14": [155, "65 70 80", "60 65 70 80", "60 65 70 80", "55 60 65 70 75", "60 65 70", "60 70"],
    "15": [155, "60 65", "60 65", "55 60 65 70", "55 60 65 70", "50 55 60 65 70", "50 55 60 65 70 75", "60 65 70 75", "60 70 75", "70 75", "70 75", "70", "70 75"],
    "16": [175, "60 65 80", "55 60 65 75", "45 50 55 60 65", "45 50 55 60 65 70 80", "45 50 55 60 65 70 75", "50 55 60 65 70 75", "60 65 70 75 85", "70 75", "65 70", "70 75", "70", "75"],
    "17": [185, "50 55", "40 45 50 55", "40 45 50 55 60", "40 45 50 55 60 65", "40 45 50 55 60 65", "40 45 50 55 60 65 70", "40 45 50 55 65 70 75", "40 45 50 55 60 65 70", "60 65 70", "60 65 70", "65 70", "70", "65", "70"],
    "18": [205, "40 45", "35 40 45 50 55", "35 40 45 50 55 60", "35 40 45 50 55 60 65", "35 40 45 50 55 60 65", "35 40 45 50 55 60 65", "35 40 45 50 55 60 65 70", "35 40 45 50 55 60 65 70", "35 40 45 50 60 65", "35 40 45", "35 40 45", "30 35 40"],
    "19": [215, "35 40 45 50 55", "35 40 45 50 55", "35 40 45 50 55", "35 40 45 50 55", "30 35 40 45 50 55 60", "30 35 40 45 50 55", "30 35 40 45 50 55", "30 35 40 45 50 55", "30 35 40 45", "30 35 40", "30 35"],
    "20": [225, "35 40", "35 40 45 50 55", "30 35 40 45 50", "30 35 40 45 50 55", "30 35 40 45 50 55 60", "30 35 40 45 50 55 60", "30 35 40 45 50 55", "30 35 40 45", "30 35 40 45", "30 35 40"],
    "21": [235, "35 40 45", "35 40 45", "30 35 40 45 50", "30 35 40 45", "30 35 40 45 50", "30 35 40 45", "30 35 40", "30 35 40", "30 35 40"],
    "22": [245, "30 35", "30 35 40", "30 35 40", "30 35 40 45 50", "30 35 40 45 50", "30 35 40 45", "30 35 40 45", "30 35"],
    "16C": [185, "75", "65 75", "65 75", "65 75", "65 75"]
  }
}

const cars = ['Легковая', 'Кроссовер, минивэн, «Нива»', 'Внедорожник', '«Газель»']
const money = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0₸'
const shortCars = ['Легковая', 'Кроссовер', 'Внедорожник', '«Газель»']
// Какой машине обычно подходит каждый частый размер
const presetCars = [0, 0, 0, 0, 1, 1, 2, 3]
function presetCar(i,car,manualCar) {
  return manualCar && car!==3 && presetCars[i]!==3 ? car : presetCars[i]
}
const countText = n => n + (n === CENY.wheels ? '\u00a0колеса' : '\u00a0колёс')
const sizeText = ([w,p,r], van) => w + '/' + p + ' R' + r + (van ? 'C' : '')
const diameter = ([w,p,r]) => r * CENY.inch + 2 * w * p / 100
const sequence = (start,end,step=1) => Array.from({length:1 + Math.floor((end-start)/step)}, (_,i) => start + step*i)
const nearest = (arr,n) => arr.reduce((a,b) => Math.abs(b-n) < Math.abs(a-n) ? b : a)

// Размеры из рабочего списка, а не рекомендация для конкретной модели.
function ranges([w,,r], van) {
  const rims = van ? [CENY.commercial] : sequence(CENY.bands[0], CENY.ends[CENY.ends.length-1])
  const row = CENY.sizes[van ? CENY.commercial + 'C' : nearest(rims,r)]
  const widths = row.slice(1).map((_,i) => row[0] + i*CENY.widthStep)
  const profiles = row[1 + widths.indexOf(nearest(widths,w))].split(' ').map(Number)
  return [widths, profiles, rims]
}
function fit(size, van) {
  return ranges(size,van).map((options,i) => nearest(options,size[i]))
}

function quote(s) {
  const van = s.car === 3
  const n = van && s.six !== false ? CENY.dually : CENY.wheels
  const band = van ? 0 : CENY.ends.findIndex(end => s.size[2] <= end)
  const base = s.set ? CENY.assembled[s.car] : CENY.fitting[s.car][band]
  const price = n === CENY.dually ? (s.set ? CENY.vanSet : CENY.vanFit) : base
  const low = !s.set && s.size[1] <= CENY.profileLimit
  const flat = !van && s.flat
  const lines = [[(s.set ? 'Смена готовых колёс' : 'Смена с перебортовкой') + ' · ' + countText(n),price]]
  function add(title,qty,rate) {
    if (qty) lines.push([title + ' · ' + qty + ' × ' + money(rate),qty * rate])
  }
  if (!s.set && (low || flat)) add([low && 'Низкий профиль',flat && 'Run Flat'].filter(Boolean).join(' и '),n,CENY.hard)
  if (s.repair) add(s.repair === 'patch' ? 'Грибок изнутри' : 'Жгут',s.holes,CENY[s.repair])
  if (!s.set) {
    add('Вентили',s.valves,CENY.valve)
    add('Установка датчиков',s.sensors,CENY.sensor)
  }
  add('Мойка',s.wash,CENY.wash)
  if (s.storage) lines.push(['Хранение · ' + (s.set ? 'с дисками' : 'без дисков') + ', ' + CENY.wheels + ' шт., ' + CENY.months + ' мес.',s.set ? CENY.storeSet : CENY.store])
  return {n,low,flat,lines,total:lines.reduce((sum,line) => sum + line[1],0),minutes:CENY.minutes[s.car]}
}

const minute = 60000
const day = 24 * 60 * minute
const pad = n => String(n).padStart(2,'0')
const clock = m => pad(Math.floor(m/60)) + ':' + pad(m%60)
const summer = month => month >= CENY.summerFrom && month < CENY.winterFrom
const dateLabel = (stamp,year=false) => new Date(stamp).toLocaleDateString('ru-RU',{
  timeZone:'UTC',day:'numeric',month:'long',year:year ? 'numeric' : undefined
})
function schedule(now,car=0) {
  // Считаем по времени мастерской независимо от часового пояса устройства.
  const local = now + CENY.offset * 60 * minute
  const midnight = Math.floor(local / day) * day
  const days = sequence(0,CENY.days-1).map(i => {
    const date = midnight + i*day
    const times = sequence(CENY.open*60,CENY.close*60-CENY.minutes[car],CENY.step)
      .filter(m => date + m*minute >= local + CENY.lead*minute)
    return {date,times}
  })
  return {days,month:new Date(local).getUTCMonth()+1,local}
}
function selectSlot(days,date,time) {
  const selected = days.find(d=>d.date===date && d.times.length) || days.find(d=>d.times.length)
  const valid = time!=='' && selected.date===date && selected.times.includes(+time)
  return {selected,valid}
}
function monthPosition(local) {
  const today = new Date(local)
  const month = today.getUTCMonth()
  const length = new Date(Date.UTC(today.getUTCFullYear(),month+1,0)).getUTCDate()
  const part = (today.getUTCDate()-.5)/length
  return {year:(month+part)/12,half:(month%6+part)/6,row:month<6?1:2}
}

function message(s,q,date,time) {
  return [
    'Здравствуйте, хочу записаться на шиномонтаж.',
    cars[s.car] + ', ' + countText(q.n) + '. ' + sizeText(s.size,s.car === 3) + (q.flat ? ', Run Flat' : '') + '.',
    'Меняю на ' + (s.winter ? 'зимние' : 'летние') + '. Привезу ' + (s.set ? 'колёса на дисках.' : 'шины отдельно.'),
    ...q.lines.map(([label,price]) => label + ': ' + money(price)),
    ...(s.storage && q.n>CENY.wheels ? ['Хранение остальных колёс прошу согласовать отдельно.'] : []),
    'Итого примерно ' + money(q.total) + ', грузики включены.',
    dateLabel(date,true) + (time === '' ? ', время пока не выбрано.' : ' в ' + clock(Number(time)) + ' по Петропавловску.'),
    'Подтвердите, пожалуйста, время и стоимость.'
  ].join('\n')
}
const wa = text => 'https://wa.me/' + CENY.phone.replace(/\D/g,'') + '?text=' + encodeURIComponent(text)

// Все координаты колеса в миллиметрах. Свет падает сверху слева.
// Высота кадра постоянна, иначе крупная шина сдвигает кнопки «плюс» и «минус» под пальцем.
const sceneWidth = 1000
const sceneHeight = 706
// До 632 мм масштаб честный, дальше шина растёт впятеро медленнее: самая большая, 873 мм, остаётся в кадре.
const shown = d => d<=632 ? d : 632+(d-632)*.2
function wheel(canvas,disk,s) {
  const [width,profile,rim] = s.size
  const outer = diameter(s.size)/2
  const inner = rim*CENY.inch/2
  const wall = outer-inner
  const depth = width*.29
  const zoom = shown(2*outer)/(2*outer)
  const x = sceneWidth/2 + depth*zoom/2 - 20
  // Шина стоит на полу: нижний край всегда на одном месте.
  const y = sceneHeight - 18 - outer*zoom
  const scale = Math.min(2.3, Math.max(1,canvas.clientWidth * (window.devicePixelRatio || 1)/sceneWidth))
  canvas.width = Math.round(sceneWidth*scale)
  canvas.height = Math.round(sceneHeight*scale)
  const c = canvas.getContext('2d')
  c.scale(scale,scale)
  const tau = 2*Math.PI
  function circle(radius,fill,stroke,line=1) {
    c.beginPath()
    c.arc(0,0,radius,0,tau)
    if(fill) { c.fillStyle = fill; c.fill() }
    if(stroke) { c.strokeStyle = stroke; c.lineWidth = line; c.stroke() }
  }
  function path(points,fill,stroke,line=1) {
    c.beginPath()
    points.forEach(([a,b],i) => i ? c.lineTo(a,b) : c.moveTo(a,b))
    if(fill) { c.closePath(); c.fillStyle=fill; c.fill() }
    if(stroke) { c.strokeStyle=stroke; c.lineWidth=line; c.stroke() }
  }
  function shades(gradient,stops) {
    for(const [offset,color] of stops) gradient.addColorStop(offset,color)
    return gradient
  }
  c.translate(x,y)
  c.scale(zoom,zoom)
  c.save()
  c.translate(-depth*.6,outer)
  c.scale(1,.065)
  circle(outer*.92,shades(c.createRadialGradient(0,0,0,0,0,outer*.92),
    [[0,'#121b29ac'],[.34,'#26374667'],[1,'#35445900']]))
  c.restore()
  // Беговая дорожка. У кромок блоки уходят за боковину.
  c.save()
  c.translate(-depth+3,0)
  circle(outer-3,'#101419')
  c.restore()
  const rows = s.winter ? 38 : 45
  const tracks = s.winter ? 3 : 4
  for(let j=0;j<rows;j++) {
    const a = Math.PI*(j+.03)/rows
    const b = Math.PI*(j+.95)/rows
    const light = Math.round(29+53*Math.sin(a)*(.85+.6*Math.cos(a)))
    for(let k=0;k<tracks;k++) {
      const u = k/tracks, v = (k+.94)/tracks
      const p = (t,f) => {
        const angle = a+(b-a)*f
        return [-(outer-3)*Math.sin(angle)-depth*(1-t),-(outer-3)*Math.cos(angle)]
      }
      const skew = s.winter ? (k%2 ? -.19 : .19) : .1
      const lum = Math.round(light*(k===0 ? .68 : k===1 ? 1 : .83))
      path([p(u,0),p(v,skew),p(v,1+skew),p(u,1)],'rgb('+lum+','+(lum+4)+','+(lum+9)+')','#0a0e13',2)
      path([p(u,.12),p(v,skew+.12)],null,'#b8c2ce77',1.5)
      if(s.winter) {
        for(const f of [.36,.66]) {
          path(sequence(0,6).map(i=>p(u+(v-u)*i/6,f+skew*i/6+(i%2 ? .1 : 0))),null,'#10141c',1.65)
        }
        if(j%2===0 && k===(j%4 ? 0 : 2) && Math.sin(a)>.42) {
          c.save()
          c.translate(...p((u+v)/2,.52))
          c.scale(1,Math.sin(a))
          circle(5,'#cbd4da','#11151d',2)
          circle(2,'#545f6d')
          c.restore()
        }
      }
    }
  }

  circle(outer-1,shades(c.createRadialGradient(0,0,inner,0,0,outer),[
    [0,'#06080c'],[.05,'#111419'],[.09,'#34383d'],[.14,'#181b20'],
    [.36,'#25292e'],[.62,'#252a30'],[.79,'#30353b'],[.86,'#171c22'],[.91,'#42484e'],[1,'#0b0e12']
  ]))
  circle(outer-1,shades(c.createLinearGradient(-outer*.48,-outer,outer*.45,outer),[
    [0,'#9ba9b638'],[.29,'#e4edff0a'],[.65,'#00030a66'],[1,'#03070bb8']
  ]))
  for(let j=0;j<112;j++) {
    c.save()
    c.rotate(tau*j/112)
    const shoulder = Math.min(wall*.145,j%2 ? 12 : 17)
    path([[-5,-outer+shoulder],[-12,-outer+2],[3,-outer],[7,-outer+shoulder]],
      j%2 ? '#12161bbb' : '#161a20bb','#0b0d1288',1)
    path([[4,-outer+3],[8,-outer+shoulder]],null,'#a3b3bf66',1.4)
    c.restore()
  }
  for(const f of [.06,.115,.16,.19,.795,.82,.855]) {
    circle(inner+wall*f,null,'#070a0eb0',2)
    circle(inner+wall*f+1.7,null,'#bac2cd47',1)
  }
  for(let j=0;j<480;j++) {
    const a=tau*j/480
    if(Math.abs(Math.cos(a))>.63) continue
    c.save()
    c.rotate(a)
    path([[0,-inner-wall*.25],[1,-inner-wall*.76]],null,j%3 ? '#080c1155' : '#b0bdcb3d',1)
    c.restore()
  }
  // Литые буквы идут по радиусу, каждая сохраняет собственную ширину.
  const mid = inner + wall*.5
  function lettering(text,angle,px,ink,reverse=false,spacing=2) {
    c.save()
    c.font='700 '+px+'px "IBM Plex Sans", Arial, sans-serif'
    c.textAlign='center'
    c.textBaseline='middle'
    const steps = [...text].map(ch=>(c.measureText(ch).width+spacing)/mid)
    const dir=reverse ? -1 : 1
    c.rotate(angle-dir*steps.reduce((a,b)=>a+b,0)/2)
    for(const [i,ch] of [...text].entries()) {
      c.rotate(dir*steps[i]/2)
      c.save()
      c.translate(0,-mid)
      if(reverse) c.rotate(Math.PI)
      c.fillStyle='#05080c'
      c.fillText(ch,1,2)
      c.fillStyle=ink
      c.fillText(ch,0,0)
      c.restore()
      c.rotate(dir*steps[i]/2)
    }
    c.restore()
  }
  const px=Math.min(wall*.54,mid*.225,65)
  const segment=Math.max(.51,px*2.75/mid)
  lettering(String(width),-segment,px,'#ffffff')
  lettering('/',-segment*.43,px*.74,'#b5c4d4')
  lettering(String(profile),0,px,'#ffffff')
  lettering('R'+rim+(s.car===3?'C':''),segment,px*(s.car===3 ? .81 : 1),'#ffffff')
  for(const side of [-1,1]) {
    c.save()
    c.rotate(side*(segment+.32))
    c.translate(0,-mid)
    c.scale(side,1)
    path([[-6,-12],[6,0],[-6,12]],null,'#77caff',6)
    c.restore()
  }
  lettering(s.winter?'ЗИМНИЕ':'ЛЕТНИЕ',Math.PI,Math.min(wall*.36,34),'#c1c8ce',true,4)
  for(const side of [-1,1]) {
    c.save()
    c.rotate(side*2.46)
    c.translate(0,-mid)
    const radius = Math.min(16,wall*.17)
    if(!s.winter) circle(radius*.48,null,'#bec9d0',2.4)
    for(let i=0;i<(s.winter ? 6 : 8);i++) {
      c.rotate(tau/(s.winter?6:8))
      path([[0,s.winter?0:radius*.7],[0,radius]],null,'#bec9d0',2.5)
      if(s.winter) path([[-5,radius*.75],[0,radius*.48],[5,radius*.75]],null,'#bec9d0',2)
    }
    c.restore()
  }
  lettering('RADIAL',-1.53,Math.min(22,wall*.25),'#9098a1',false,3)
  lettering('TUBELESS',1.53,Math.min(22,wall*.25),'#9098a1',false,3)
  // Тормозной диск просвечивает между настоящими спицами.
  circle(inner+1,'#080c11')
  circle(inner*.79,shades(c.createLinearGradient(-inner,0,inner,inner),[[0,'#24292e'],[.5,'#62676b'],[1,'#14191f']]))
  for(let i=0;i<36;i++) {
    c.save()
    c.rotate(i*tau/36)
    c.translate(0,inner*.72)
    circle(inner*.014,'#171c21')
    c.restore()
  }
  if(disk.naturalWidth) {
    c.save()
    circle(inner+1)
    c.clip()
    // disk.webp, 443 × 436. Центр обода (224, 223), внешний край на 173,5 px.
    const k=inner/173.5
    c.drawImage(disk,-224*k,-223*k,443*k,436*k)
    c.restore()
  }
  return {x,y,mid:mid*zoom,segment,radius:outer*zoom}
}

function init() {
  const $ = id => document.getElementById(id)
  const all = selector => Array.from(document.querySelectorAll(selector))
  const radio = name => document.querySelector('input[name="'+name+'"]:checked')?.value ?? ''
  const choose = (name,value) => { document.querySelector('input[name="'+name+'"][value="'+value+'"]').checked = true }
  const put = (id,text) => { if ($(id).textContent !== text) $(id).textContent = text }
  const wheelNode = $('wheel')
  const dims = all('.control select')
  const presets = all('[data-size]')
  let size = [...CENY.presets[CENY.defaultSize]]
  let car = Number(radio('car'))
  let manualSeason = false
  let manualCar = false
  let geometry, pending, speech, previous = '', lastView = '', calKey = ''
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const animations = new WeakMap()
  function replace(node,...children) {
    node.textContent=''
    node.append(...children)
  }
  function move(node,frames,duration) {
    if (reduced.matches || !node.animate) return
    const active=animations.get(node)
    if(active) active.cancel()
    animations.set(node,node.animate(frames,{duration,easing:'ease-out'}))
  }
  function read() {
    return {size,car,six:Number(radio('axle'))===CENY.dually,set:radio('bring')==='set',
      flat:$('flat').checked,winter:radio('season')==='winter',storage:$('keep').checked,
      repair:$('repair').value,holes:+$('holes').value,valves:+$('valves').value,
      sensors:+$('sensors').value,wash:+$('wash').value}
  }
  function draw() {
    pending = null
    geometry = wheel(wheelNode,$('disk'),read())
    const d = diameter(size)
    const ruler = document.querySelector('.measure')
    ruler.style.height = geometry.radius*2/sceneHeight*100 + '%'
    ruler.style.top = geometry.y/sceneHeight*100 + '%'
    put('mm','Ø ' + Math.round(d) + ' мм')
    wheelNode.setAttribute('aria-label',sizeText(size,car===3) + ', ' + (read().winter?'зимние':'летние') +
      '. Наружный диаметр ' + Math.round(d) + ' мм. Размер можно поменять списками и кнопками.')
    if ($('disk').naturalWidth) wheelNode.parentElement.classList.add('drawn')
  }
  function requestDraw() {
    if(!pending) pending=requestAnimationFrame(draw)
  }
  function numbers(node,list,value,format=String) {
    const key = list.join(',') + '/' + format(list[0])
    if(node.dataset.list !== key) {
      replace(node,...list.map(n=>new Option(format(n),String(n))))
      node.dataset.list = key
    }
    node.value = String(value)
  }
  function syncSize(notice='') {
    const van = car===3
    const choices = ranges(size,van)
    dims.forEach((node,i) => {
      const list = choices[i]
      numbers(node,list,size[i],n => i===2 ? 'R'+n+(van?'C':'') : String(n))
      node.disabled = list.length===1
      for(const btn of node.parentElement.querySelectorAll('button')) {
        const end = list.indexOf(size[i]) + Number(btn.dataset.step)
        btn.disabled = !list[end]
      }
    })
    presets.forEach((button,i) => {
      button.setAttribute('aria-pressed',sizeText(CENY.presets[i],presetCars[i]===3) === sizeText(size,van))
    })
    put('limit',notice || (van ? 'Для «Газели» подойдут только R'+CENY.commercial+'C.' : ''))
    requestDraw()
  }
  function updateDim(i,value) {
    if(size[i]===value) return
    const next = [...size]
    next[i] = value
    size = fit(next,car===3)
    const adjusted = size.some((n,j)=>n!==next[j])
    syncSize(adjusted ? 'Такого сочетания нет в списке. Ближайший размер: '+sizeText(size,car===3)+'.' : '')
    render()
  }
  dims.forEach((node,i) => {
    node.addEventListener('change',()=>updateDim(i,Number(node.value)))
    node.parentElement.querySelectorAll('button').forEach(btn=>{
      btn.addEventListener('click',()=>{
        const option = node.options[node.selectedIndex+Number(btn.dataset.step)]
        if(option) updateDim(i,Number(option.value))
      })
    })
  })
  presets.forEach((btn,i)=>btn.addEventListener('click',()=>{
    const before=car
    car=presetCar(i,car,manualCar)
    choose('car',car)
    size=[...CENY.presets[i]]
    syncSize(before===car?'':'Выбрана машина: '+cars[car]+'.')
    if(before!==car) refresh(true)
    else render()
  }))

  // Фиксируем геометрию в момент касания, чтобы рост шины не менял отсчёт угла.
  let drag
  function angle(e,g) {
    return Math.atan2((e.clientX-g.left)*g.k-g.x, g.y-(e.clientY-g.top)*g.k)
  }
  wheelNode.addEventListener('pointerdown',e=>{
    if(!geometry || !e.isPrimary || e.button!==0) return
    const rect=wheelNode.getBoundingClientRect()
    const g={...geometry,left:rect.left,top:rect.top,k:sceneWidth/rect.width}
    const a=angle(e,g)
    if(Math.abs(a)>1.2 || (e.clientY-g.top)*g.k>g.y-g.mid*.28) return
    const i=Math.abs(a)<g.segment/2 ? 1 : a<0 ? 0 : 2
    if(dims[i].disabled) { put('limit','Для этого размера доступно одно значение.'); return }
    drag={g,a,i,id:e.pointerId,start:dims[i].selectedIndex,moved:false,list:ranges(size,car===3)[i]}
    wheelNode.setPointerCapture(e.pointerId)
    dims[i].parentElement.classList.add('active')
  })
  wheelNode.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId) return
    const {g,a,i,list,start}=drag
    const delta=angle(e,g)-a
    if(Math.abs(delta)>Math.PI) return
    const steps=Math.round(delta/.19)
    if(steps) drag.moved=true
    const index=Math.max(0,Math.min(list.length-1,start+steps))
    updateDim(i,list[index])
    if(index!==start+steps) put('limit','Для этого сочетания достигнута граница размера.')
  })
  function release(e) {
    if(drag?.id!==e.pointerId) return
    const node=dims[drag.i]
    node.parentElement.classList.remove('active')
    if(!drag.moved && e.type==='pointerup') {
      node.focus()
      if(typeof node.showPicker==='function') {
        try { node.showPicker() } catch { node.focus() }
      }
    }
    drag=null
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture']) wheelNode.addEventListener(type,release)

  function render() {
    $('axle').hidden = car!==3
    const set=radio('bring')==='set'
    $('flat').parentElement.hidden=car===3
    $('fee').hidden=car===3
    if(car===3) $('flat').checked=false
    for(const id of ['valves','sensors']) {
      $(id).parentElement.hidden=set
      if(set) $(id).value='0'
    }
    $('set-note').hidden=!set
    const n=car===3 && Number(radio('axle'))===CENY.dually ? CENY.dually : CENY.wheels
    const repair=$('repair').value
    $('patch-note').hidden=!set || repair!=='patch'
    $('holes').parentElement.hidden=!repair
    put('repair-price',repair?'По '+money(CENY[repair])+' за прокол':'')
    for(const id of ['holes','valves','sensors','wash']) {
      const min=id==='holes'?1:0
      const unit=id==='wash'?' кол.':' шт.'
      numbers($(id),sequence(min,n),Math.max(min,Math.min(n,+$(id).value || 0)),qty=>qty ? qty+unit : 'Нет')
    }
    const s=read()
    const q=quote(s)
    const mark=sizeText(size,car===3)
    const total=money(q.total)
    const unusual=(car===2 && size[2]<CENY.bands[1]) || (car===1 && size[2]===CENY.bands[0]) || (car===0 && size[0]>=CENY.presets[6][0])
    put('vehicle-note',unusual?'Проверьте размер на шине.':car===3?'Для «Газели» выбрано '+mark+'.':'')
    put('basis',shortCars[car]+', '+countText(n))
    put('amount',total)
    put('low-note',q.low?'В цене доплата за низкий профиль: '+money(q.n*CENY.hard):'')
    put('fee',s.set?'Для колёс в сборе доплаты за профиль и Run Flat нет.':
      (q.low?'Профиль '+size[1]+' не выше '+CENY.profileLimit+'. ':'') +
      (q.low || s.flat ? 'Учтена одна доплата '+money(CENY.hard)+' за колесо'+(q.low && s.flat?', даже с Run Flat.':'.')
        :'За профиль '+CENY.profileLimit+' и ниже или Run Flat при перебортовке добавим '+money(CENY.hard)+' за колесо.'))
    put('storage-note',CENY.wheels+' шт. '+(s.set?'с дисками':'без дисков')+' на '+CENY.months+' мес. · '+money(s.set?CENY.storeSet:CENY.store)+
      (n>CENY.wheels?'. Дополнительные колёса по договорённости.':''))
    put('tag-size',mark)
    put('tag-car',cars[car]+' · '+countText(n)+' · на '+(s.winter?'зимние':'летние'))
    const key=JSON.stringify([s,q.total])
    if(key!==previous) {
      replace($('lines'),...q.lines.map(([name,cost])=>{
        const row=document.createElement('div')
        const dt=document.createElement('dt'),dd=document.createElement('dd')
        dt.textContent=name
        dd.textContent=money(cost)
        row.append(dt,dd)
        return row
      }))
      put('sum',total)
      if(previous) move(document.querySelector('.paper'),[{transform:'rotate(0)'},{transform:'rotate(1.7deg)'},{transform:'rotate(-.7deg)'},{transform:'rotate(0)'}],360)
      clearTimeout(speech)
      speech=setTimeout(()=>put('announce',mark+', примерно '+total),420)
      previous=key
    }
    const view=size[2]+'/'+s.winter
    if(view!==lastView) {
      if(lastView) move(wheelNode,[{transform:'translateX(-1.1%) rotate(-4deg)'},{transform:'translateX(.3%) rotate(1deg)'},{transform:'none'}],300)
      lastView=view
      requestDraw()
    }
    put('duration','На смену колёс уйдёт около '+q.minutes+' минут.')
    const time=radio('time')
    const text=message(s,q,Number($('date').value),time)
    put('message',text)
    if(time) {
      $('send').href=wa(text)
      $('send').removeAttribute('aria-disabled')
    } else {
      $('send').removeAttribute('href')
      $('send').setAttribute('aria-disabled','true')
    }
    put('send-hint',time?'Проверьте текст и отправьте его в WhatsApp. Дождитесь подтверждения.':'Сначала выберите время.')
  }

  function refresh(force=false) {
    const {days,month,local}=schedule(Date.now(),car)
    const key=car+'/'+days[0].date+'/'+days[0].times.length
    if(key===calKey && !force) return
    calKey=key
    if(!manualSeason) choose('season',summer(month)?'summer':'winter')
    const pos=monthPosition(local)
    const calendar=$('today').parentElement
    calendar.style.setProperty('--today',pos.year)
    calendar.style.setProperty('--half',pos.half)
    calendar.dataset.row=pos.row
    $('today').title=dateLabel(local)
    const date=Number($('date').value),time=radio('time')
    const {selected,valid}=selectSlot(days,date,time)
    replace($('date'),...days.map(({date,times},i)=>{
      const prefix=i===0?'Сегодня, ':i===1?'Завтра, ':new Date(date).toLocaleDateString('ru-RU',{weekday:'short',timeZone:'UTC'})+', '
      const option=new Option(prefix+dateLabel(date)+(times.length?'':' · приём окончен'),String(date))
      option.disabled=!times.length
      return option
    }))
    $('date').value=String(selected.date)
    if(time && !valid) put('expired','Выберите другое время')
    const focus=document.activeElement?.name==='time'
    replace($('slots'),...selected.times.map(m=>{
      const label=document.createElement('label')
      const input=document.createElement('input')
      input.type='radio'
      input.name='time'
      input.value=String(m)
      input.checked=valid && +time===m
      const span=document.createElement('span')
      span.textContent=clock(m)
      label.append(input,span)
      return label
    }))
    if(focus) ($('slots').querySelector(':checked') || $('slots').querySelector('input')).focus({preventScroll:true})
    render()
  }
  document.addEventListener('change',e=>{
    const el=e.target
    if(dims.includes(el)) return
    if(el.name==='car') {
      manualCar=true
      const van=car===3
      car=+el.value
      if(car===3) size=[...CENY.presets[presetCars.indexOf(3)]]
      if(van && car!==3) size=fit(size,false)
      syncSize()
      return refresh(true)
    }
    if(el.name==='season') manualSeason=true
    if(el.id==='date' || el.name==='time') {
      put('expired','')
      if(el.id==='date') {
        const old=$('slots').querySelector(':checked')
        if(old) old.checked=false
      }
      refresh(el.id==='date')
    }
    render()
  })
  $('send').addEventListener('click',e=>{
    refresh()
    if(!$('send').hasAttribute('href')) e.preventDefault()
  })
  const menu=document.querySelector('.menu')
  document.addEventListener('click',e=>{if(!menu.contains(e.target) || e.target.closest('a')) menu.open=false})
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && menu.open) { menu.open=false; menu.querySelector('summary').focus() }
  })
  $('disk').addEventListener('load',requestDraw)
  window.addEventListener('load',requestDraw)
  window.addEventListener('resize',requestDraw)
  window.addEventListener('pageshow',()=>refresh(true))
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) refresh(true) })
  syncSize()
  refresh(true)
  setInterval(refresh,1000)
}
if(typeof document!=='undefined') init()
if(typeof module!=='undefined') module.exports={CENY,presetCars,presetCar,selectSlot,monthPosition,fit,ranges,diameter,quote,schedule,summer,dateLabel,clock,message,wa,sizeText,wheel,sceneWidth,sceneHeight}
