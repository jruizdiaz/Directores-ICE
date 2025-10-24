// =====================
// CONFIGURACIÓN ESCENARIOS
// =====================
/* global LLM_MODE */
const SCENARIOS = [
  {
    id: 'A',
    title: 'ElectroHogar • Heladeras & LFE',
    persona: 'Santiago P, Director de E‑commerce en cadena de electrodomésticos (1.200 SKUs, 180 tiendas físicas, omnicanal). Prioriza margen, disponibilidad y retiro en tienda.',
    initialPrompt: `Situación inicial: Estancamiento en ventas online (-7% YoY) en categoría Heladeras de Alta Eficiencia Energética (LFE). Objetivo general: recuperar crecimiento y elevar margen. Presupuesto trimestral limitado.\nRestricciones: logística con roturas históricas 3.2%, SLA de 48h en AMBA, ERP legacy SAP. ¿Cómo lo abordarías?`,
    dynamicTweaks: [
      'Nuevo requisito: Aumentó el costo de flete 18%. Ajustá la propuesta logística y pricing.',
      'Nuevo requisito: El fabricante exige mostrar etiqueta de eficiencia y garantía extendida en PDP.',
      'Nuevo requisito: Pico estacional en julio; planificá campañas y stock de seguridad.'
    ]
  },
  {
    id: 'B',
    title: 'Indumentaria Deportiva • D2C',
    persona: 'María L, Directora de E‑commerce en marca D2C de indumentaria técnica. 60% ventas mobile, alto ticket promocional. Foco en retention y personalización.',
    initialPrompt: `Situación inicial: Caída del LTV y aumento del CAC. Necesitamos relanzar la tienda con personalización, mejorar conversión mobile y reducir devoluciones por talles.\nRestricciones: PIM básico, fotos irregulares, sin guías de talles dinámicas. ¿Tu enfoque?`,
    dynamicTweaks: [
      'Nuevo requisito: Calendario de lanzamientos cápsula cada 3 semanas; definí el backlog y feature flags.',
      'Nuevo requisito: Integrar probador virtual de talles con data de devoluciones.',
      'Nuevo requisito: Política de cambios express en 24h para clientes fidelizados.'
    ]
  },
  {
    id: 'C',
    title: 'Alimentos Gourmet • Marketplace',
    persona: 'Diego R, Director de E‑commerce de marketplace de productores gourmet (frescos/refrigerados). Cumplimiento sanitario y cadena de frío críticos.',
    initialPrompt: `Situación inicial: Expandir a 3 provincias con productos refrigerados. Necesitamos onboarding de sellers, verificación sanitaria y experiencia unificada.\nRestricciones: Cadena de frío tercerizada, múltiples couriers, checkouts fragmentados. ¿Propuesta integral?`,
    dynamicTweaks: [
      'Nuevo requisito: Trazabilidad por lote y recall en 24h; diseñá el flujo y auditoría.',
      'Nuevo requisito: Etiquetado nutricional y alérgenos obligatorio en PDP y factura.',
      'Nuevo requisito: Ventanas de entrega programada y multiorigen por carrito.'
    ]
  }
];

const CRITERIA = {
  1: [
    ['objetivo','meta','kpi','crecimiento','margen'],
    ['segmento','público','buyer','persona'],
    ['catálogo','sku','pdp','atributos'],
    ['price','pricing','margen','promoción'],
    ['canal','omnicanal','retiro','tienda','marketplace'],
    ['restricción','limitación','sla','erp','sap','riesgo']
  ],
  2: [
    ['arquitectura','cms','headless','pim','oms','erp','api','middleware'],
    ['ux','ui','seo','velocidad','core web vitals','accesibilidad'],
    ['logística','envío','fulfillment','última milla','fifo','frío'],
    ['pagos','psp','fraude','tokenización','cuotas','qr'],
    ['compliance','legal','datos','privacidad','rgpd','aae'],
    ['analítica','gtm','ga4','crm','cdp','dash','atribución'],
    ['plan','cronograma','sprint','backlog','raci']
  ],
  3: [
    ['lanzamiento','go live','rollout','piloto'],
    ['kpi','metas','conversión','ltv','cac','aov','nps'],
    ['riesgo','mitigación','contingencia','plan b'],
    ['sla','soporte','atc','devolución'],
    ['costo','presupuesto','roi','payback']
  ]
};

// =====================
// ESTADO Y UTILIDADES
// =====================
const state = {
  running: false,
  timeLeft: 25*60,
  stage: 1,
  agents: {},
  transcripts: {}
};

function el(html){ const d=document.createElement('div'); d.innerHTML=html.trim(); return d.firstChild; }
function fmtTime(s){ const m=Math.floor(s/60).toString().padStart(2,'0'); const ss=(s%60).toString().padStart(2,'0'); return `${m}:${ss}`; }

function initAgents(){
  const grid = document.getElementById('agentsGrid');
  grid.innerHTML = '';
  SCENARIOS.forEach(s=>{
    state.agents[s.id] = { score:0, tweaksIdx:0, decided:false, stage:1, criteriaHit:{1:new Set(),2:new Set(),3:new Set()}, messages:[] };
    grid.appendChild(renderAgentCard(s));
    pushAgentMsg(s.id, `Soy ${s.persona}.`, 'agent');
    pushAgentMsg(s.id, s.initialPrompt, 'agent');
    renderProgress(s.id);
  });
}

function renderAgentCard(s){
  const card = el(`
    <article class="agent" id="agent-${s.id}">
      <header>
        <h2>${s.title} <span class="badge">Director</span></h2>
        <div class="stage" id="stage-${s.id}">
          <span class="stage-dot ${state.stage===1?'active':''}"></span>
          <span class="stage-dot ${state.stage===2?'active':''}"></span>
          <span class="stage-dot ${state.stage===3?'active':''}"></span>
        </div>
      </header>
      <div class="chat">
        <div class="messages" id="messages-${s.id}"></div>
        <div class="kpibox" id="kpi-${s.id}"></div>
        <div class="composer">
          <textarea id="input-${s.id}" placeholder="Escribe tu respuesta al Director… (usa términos técnicos, KPIs y un plan claro)"></textarea>
          <div class="row">
            <button class="btn" onclick="sendMsg('${s.id}')">Enviar</button>
            <button class="btn ghost" onclick="hint('${s.id}')">Pista</button>
          </div>
        </div>
      </div>
    </article>
  `);
  return card;
}

function pushAgentMsg(id, text, role='agent'){
  const box = document.getElementById('messages-'+id);
  const msg = el(`<div class="msg ${role}">${escapeHtml(text)}</div>`);
  box.appendChild(msg);
  box.scrollTop = box.scrollHeight;
  state.agents[id].messages.push({ role, text, ts: Date.now(), stage: state.stage });
}

function escapeHtml(str){
  return str.replace(/[&<>\n]/g, s=>({"&":"&amp;","<":"&lt;",">":"&gt;","\n":"<br>"}[s]));
}

function renderProgress(id){
  const kpi = document.getElementById('kpi-'+id);
  const hits = state.agents[id].criteriaHit[state.stage] || new Set();
  kpi.innerHTML = '';
  kpi.appendChild(el(`<span class="chip">Etapa ${state.stage}: criterios cubiertos ${hits.size}/${CRITERIA[state.stage].length}</span>`));
  const bar = el(`<div class="progress" style="width:100%"><div style="width:${(hits.size/CRITERIA[state.stage].length)*100}%"></div></div>`);
  kpi.appendChild(bar);
}

async function sendMsg(id){
  const ta = document.getElementById('input-'+id);
  let text = ta.value.trim();
  if(!text) return;
  pushAgentMsg(id, text, 'user');
  ta.value='';

  if(LLM_MODE){
    const scenario = SCENARIOS.find(s=>s.id===id);
    const payload = { scenario, stage: state.stage, transcript: state.agents[id].messages };
    try {
      const res = await fetch('/api/chat', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ prompt: text, context: payload }) });
      const json = await res.json();
      pushAgentMsg(id, json.reply || '[Sin respuesta del modelo]', 'agent');
    } catch(e){
      pushAgentMsg(id, 'Error de conexión con el backend LLM. Continuá en modo simulación local.', 'agent');
    }
  } else {
    scoreAndReply(id, text);
  }
}

function scoreAndReply(id, text){
  const stageCriteria = CRITERIA[state.stage];
  const lc = text.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  let hits = state.agents[id].criteriaHit[state.stage];
  stageCriteria.forEach((kwList, idx)=>{
    if(kwList.some(kw => lc.includes(kw))) hits.add(idx);
  });
  renderProgress(id);

  const need = Math.ceil(stageCriteria.length * 0.6); // 60% para avanzar
  const scenario = SCENARIOS.find(s=>s.id===id);

  if(hits.size >= need){
    if(state.agents[id].tweaksIdx < scenario.dynamicTweaks.length && state.stage < 3){
      const tweak = scenario.dynamicTweaks[state.agents[id].tweaksIdx++];
      pushAgentMsg(id, `✔️ Bien, avanzás sólido. ${tweak}`, 'agent');
    } else if(state.stage < 3){
      pushAgentMsg(id, 'Pasemos a la siguiente etapa: enfocá tu respuesta en los puntos críticos indicados.', 'agent');
    } else {
      const decision = decide(id);
      pushAgentMsg(id, decision.msg, 'agent');
      state.agents[id].decided = true;
    }
  } else {
    const missing = stageCriteria
      .map((kwList, i)=>({i, ok: hits.has(i), hint: kwList[0]}))
      .filter(x=>!x.ok)
      .slice(0,2)
      .map(x=>x.hint)
      .join(', ');
    pushAgentMsg(id, `Necesito que profundices en: ${missing}. Sé específico y justificá con datos/KPIs.`, 'agent');
  }
}

function decide(id){
  const weights = {1:0.25, 2:0.45, 3:0.30};
  let score = 0;
  [1,2,3].forEach(st=>{
    const total = CRITERIA[st].length;
    const hits = (state.agents[id].criteriaHit[st]||new Set()).size;
    score += (hits/total)*weights[st]*100;
  });
  state.agents[id].score = Math.round(score);
  const approved = score >= 70;
  const klass = approved ? 'ok' : 'no';
  return { ok: approved, msg: `Decisión final: <span class="decision ${klass}">${approved? 'APROBADO ✅':'NO APROBADO ❌'}</span>. Puntaje: ${state.agents[id].score}. ${approved? 'Buen cierre: cubriste los riesgos y KPIs clave.':'Faltó cubrir aspectos críticos: revisá riesgos, KPIs y plan de implementación con mayor detalle.'}` };
}

function hint(id){
  const list = CRITERIA[state.stage]
    .map(kw=>kw[0])
    .slice(0,5)
    .join(' · ');
  pushAgentMsg(id, `Sugerencia para esta etapa: abordá → ${list}.`, 'agent');
}

function forceNextStage(){
  if(state.stage < 3){ state.stage++; updateStageDots(); broadcast(`⏩ Avanzamos a Etapa ${state.stage}.`); } else { broadcast('Ya estás en la Etapa 3.'); }
}

function broadcast(text){
  SCENARIOS.forEach(s=> pushAgentMsg(s.id, text, 'agent'));
}

function updateStageDots(){
  SCENARIOS.forEach(s=>{
    const dots = document.querySelectorAll(`#stage-${s.id} .stage-dot`);
    dots.forEach((d,i)=>{ d.classList.toggle('active', i < state.stage); });
    renderProgress(s.id);
  });
}

// =====================
// TIMER Y CONTROL
// =====================
let timerInt = null;
function start(){
  if(state.running) return;
  state.running = true;
  document.getElementById('btnStart').disabled = true;
  initAgents();
  timerInt = setInterval(()=>{
    state.timeLeft--; document.getElementById('timer').textContent = fmtTime(state.timeLeft);
    if(state.timeLeft === 60) broadcast('⏰ Queda 1 minuto: sintetizá KPIs, riesgos y plan.');
    if(state.timeLeft <= 0){
      clearInterval(timerInt); state.running = false;
      broadcast('⏳ Tiempo finalizado. Emitiendo decisiones…');
      SCENARIOS.forEach(s=>{
        if(!state.agents[s.id].decided){
          const decision = decide(s.id);
          pushAgentMsg(s.id, decision.msg, 'agent');
          state.agents[s.id].decided = true;
        }
      });
    }
  }, 1000);
}

function reset(){
  clearInterval(timerInt);
  state.running = false;
  state.timeLeft = 25*60;
  state.stage = 1;
  state.agents = {};
  document.getElementById('timer').textContent = '25:00';
  initAgents();
  document.getElementById('btnStart').disabled = false;
}

function exportJSON(){
  const data = {};
  Object.keys(state.agents).forEach(k=>{
    data[k] = {
      score: state.agents[k].score,
      decided: state.agents[k].decided,
      messages: state.agents[k].messages
    };
  });
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `ABS_ecommerce_transcripts_${new Date().toISOString().slice(0,19)}.json`;
  a.click();
}

// Bootstrap
document.getElementById('btnStart').addEventListener('click', ()=>{ start(); });
document.getElementById('btnStage').addEventListener('click', ()=>{ forceNextStage(); });
document.getElementById('btnExport').addEventListener('click', ()=>{ exportJSON(); });
document.getElementById('btnReset').addEventListener('click', ()=>{ reset(); });
initAgents();
