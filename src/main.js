// STATE
let nodes = [];
let connections = [];
let selectedNode = null;
let selectedConn = null;
let zoomLevel = 1;
let panX = 0;
let panY = 0;
let isDragging = false;
let dragNodeId = null;
let dragOffX = 0;
let dragOffY = 0;
let isPanning = false;
let panStartX = 0;
let panStartY = 0;
let currentTool = 'select';
let liveMode = false;
let liveInterval = null;
let nodeCounter = 100;
let connCounter = 200;
let isWiring = false;
let wireFromNode = null;
let wireFromSide = null;
let wireMouseX = 0;
let wireMouseY = 0;
let collapsedNodes = new Set();
let addCtr = 0;

// DATABSE (SQLite Mockup Interface)
class StorageManager {
    static save(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
        console.log(`[SQLITE-MOCK] Storing to ${key}...`);
    }
    static load(key) {
        const d = localStorage.getItem(key);
        return d ? JSON.parse(d) : null;
    }
}

// NODE TYPES
const NT = {
    host: {
        label: 'Host', icon: 'H', cls: 'nt-host', col: '#00d4ff',
        metrics: [['Uptime', '99.8%'], ['Itens', '42']],
        tags: [{ t: 'Linux', b: 'b-host' }],
        details: { ssh: '', rdp: '', ansible: '', ip: '192.168.1.1', os: 'Ubuntu 22.04' }
    },
    trigger: { label: 'Trigger', icon: 'T', cls: 'nt-trigger', col: '#f85149', metrics: [['Cond.', 'cpu>90%'], ['Sev.', 'Medio']], tags: [{ t: 'PROBLEMA', b: 'b-trigger' }] },
    script: { label: 'Script', icon: 'S', cls: 'nt-script', col: '#e3b341', metrics: [['Arquivo', 'clear_cache.sh'], ['Timeout', '30s']], tags: [{ t: 'Shell', b: 'b-script' }] },
    condition: { label: 'Condicao', icon: '?', cls: 'nt-condition', col: '#f778ba', metrics: [['Expr', 'cpu<70%'], ['Ramos', '2']], tags: [{ t: 'IF/ELSE', b: 'b-condition' }] },
    action: { label: 'Acao', icon: 'A', cls: 'nt-action', col: '#7c3aed', metrics: [['Tipo', 'Close'], ['Alvo', 'Trigger']], tags: [{ t: 'Zabbix API', b: 'b-action' }] },
    webhook: { label: 'Webhook', icon: 'W', cls: 'nt-webhook', col: '#3fb950', metrics: [['URL', '/api/alert'], ['Method', 'POST']], tags: [{ t: 'HTTP', b: 'b-webhook' }] },
    notify: { label: 'Notificar', icon: 'N', cls: 'nt-notify', col: '#39d3f5', metrics: [['Canal', '#ops'], ['Via', 'Slack']], tags: [{ t: 'Slack', b: 'b-notify' }] },
    item: { label: 'Item', icon: 'I', cls: 'nt-host', col: '#00d4ff', metrics: [['Key', 'cpu.util'], ['Int.', '1m']], tags: [{ t: 'Agent', b: 'b-host' }] }
};

const EMOJI = {
    host: '&#128421;', trigger: '&#9889;', script: '&#128220;',
    condition: '&#128256;', action: '&#9881;', webhook: '&#128279;',
    notify: '&#128276;', item: '&#128202;'
};

const TYPE_ICONS = { trigger: '&#9889;', script: 'S', condition: '?', action: 'A', webhook: 'W', notify: 'N', item: 'I' };

const METRIC_TEMPLATES = {
    host: [
        { label: 'CPU Usage', unit: '%', range: [5, 80], color: 'var(--accent)' },
        { label: 'Memory Usage', unit: '%', range: [30, 90], color: 'var(--blue)' },
        { label: 'Disk IOPS', unit: 'iops', range: [100, 500], color: 'var(--green)' }
    ],
    item: [
        { label: 'Value', unit: 'ms', range: [10, 200], color: 'var(--cyan)' },
        { label: 'Bps', unit: 'KB/s', range: [1, 50], color: 'var(--pink)' }
    ],
    trigger: [
        { label: 'Frequencia', unit: 'x/h', range: [0, 5], color: 'var(--red)' },
        { label: 'Duração Média', unit: 'min', range: [1, 20], color: 'var(--orange)' }
    ],
    webhook: [
        { label: 'Latency', unit: 'ms', range: [50, 500], color: 'var(--green)' },
        { label: 'Success Rate', unit: '%', range: [95, 100], color: 'var(--cyan)' }
    ],
    notify: [
        { label: 'Deliveries', unit: '', range: [0, 100], color: 'var(--cyan)' },
        { label: 'Bounce Rate', unit: '%', range: [0, 2], color: 'var(--red)' }
    ],
    action: [
        { label: 'Executions', unit: '', range: [0, 50], color: 'var(--accent2)' },
        { label: 'Success', unit: '%', range: [90, 100], color: 'var(--green)' }
    ]
};

// PERSISTENCE
function saveToLocal() {
    StorageManager.save('zabbix_flow_data', { nodes, connections, panX, panY, zoomLevel });
}

function loadFromLocal() {
    const parsed = StorageManager.load('zabbix_flow_data');
    if (parsed) {
        try {
            nodes = parsed.nodes || [];
            connections = parsed.connections || [];
            panX = parsed.panX || 0;
            panY = parsed.panY || 0;
            zoomLevel = parsed.zoomLevel || 1;
            nodeCounter = Math.max(100, ...(nodes.map(n => n.id) || [0])) + 1;
            return true;
        } catch (e) { console.error('Error loading data', e); }
    }
    return false;
}

// INIT
function initFlow() {
    if (!loadFromLocal()) {
        nodes = [
            { id: 1, type: 'host', x: 60, y: 160, name: 'web-prod-01', status: 'ok' },
            { id: 2, type: 'trigger', x: 330, y: 80, name: 'CPU Alta', status: 'err', parentId: 1 },
            { id: 3, type: 'script', x: 330, y: 200, name: 'Limpar Cache', status: 'warn', parentId: 1 },
            { id: 4, type: 'condition', x: 330, y: 320, name: 'CPU < 70%?', status: 'ok', parentId: 1 },
            { id: 5, type: 'action', x: 600, y: 80, name: 'Resolver Evento', status: 'ok', parentId: 1 },
            { id: 6, type: 'notify', x: 600, y: 240, name: 'Alertar Equipe', status: 'idle', parentId: 1 },
            { id: 7, type: 'host', x: 60, y: 500, name: 'db-prod-01', status: 'warn' },
            { id: 8, type: 'trigger', x: 330, y: 440, name: 'Disco > 85%', status: 'warn', parentId: 7 },
            { id: 9, type: 'webhook', x: 330, y: 560, name: 'POST /alert', status: 'ok', parentId: 7 },
            { id: 10, type: 'notify', x: 600, y: 500, name: 'Slack #infra', status: 'idle', parentId: 7 }
        ];
        connections = [
            { id: 201, from: 1, to: 2 },
            { id: 202, from: 1, to: 3 },
            { id: 203, from: 3, to: 4 },
            { id: 204, from: 4, to: 5, active: true },
            { id: 205, from: 4, to: 6 },
            { id: 206, from: 7, to: 8 },
            { id: 207, from: 7, to: 9 },
            { id: 208, from: 8, to: 10 },
            { id: 209, from: 9, to: 10 }
        ];
    }
    renderAll();
}

// COLLAPSE HELPERS
function getChildren(parentId) { return nodes.filter(n => n.parentId === parentId); }

function isHidden(n) {
    if (n.parentId == null) return false;
    let parent = nodes.find(x => x.id === n.parentId);
    if (!parent) return false;
    if (collapsedNodes.has(parent.id)) return true;
    let ancestor = parent;
    while (ancestor && ancestor.parentId != null) {
        ancestor = nodes.find(x => x.id === ancestor.parentId);
        if (ancestor && ancestor.type === 'host' && collapsedNodes.has(ancestor.id)) return true;
    }
    return false;
}

function proxyId(nodeId) {
    let n = nodes.find(x => x.id === nodeId);
    if (!n || !isHidden(n)) return nodeId;
    let cur = n;
    while (cur.parentId != null) {
        let par = nodes.find(x => x.id === cur.parentId);
        if (!par) break;
        if (collapsedNodes.has(par.id)) {
            if (!isHidden(par)) return par.id;
        }
        cur = par;
    }
    return cur.id;
}

function toggleCollapse(nodeId) {
    if (collapsedNodes.has(nodeId)) {
        collapsedNodes.delete(nodeId);
    } else {
        collapsedNodes.add(nodeId);
    }
    renderAll();
}

function collapseAll() {
    let allIds = nodes.filter(n => !isHidden(n)).map(n => n.id);
    let allCol = allIds.every(id => collapsedNodes.has(id));
    const btn = document.getElementById('btnCollapseAll');
    if (allCol) {
        collapsedNodes.clear();
        btn.title = 'Recolher todos';
        btn.textContent = '\u22DF';
        showNotif('Todos os nos expandidos', 'ok');
    } else {
        allIds.forEach(id => collapsedNodes.add(id));
        btn.title = 'Expandir todos';
        btn.textContent = '\u22DE';
        showNotif('Todos os nos recolhidos', 'ok');
    }
    renderAll();
}

// RENDER ALL
function renderAll() {
    // Zoom-dependent wave scaling: smaller (~1.5x) when close, larger (~5x+) when far
    const waveScale = Math.max(1.5, (1 / (zoomLevel + 0.1)) * 1.2);
    document.documentElement.style.setProperty('--wave-scale', waveScale);

    renderNodes(); renderConnections(); renderMinimap();
}

function renderNodes() {
    const canvas = document.getElementById('canvas');
    canvas.innerHTML = '';

    // Zoom thresholds
    const BUBBLE_THRESHOLD = 0.7;
    const DOT_THRESHOLD = 0.4;
    const HOLLOW_THRESHOLD = 0.7; // Higher zoom = hollow nodes

    nodes.forEach(n => {
        if (isHidden(n)) return;
        const def = NT[n.type] || NT.host;
        const isCol = collapsedNodes.has(n.id);

        let lodClass = '';
        if (zoomLevel <= DOT_THRESHOLD) lodClass = 'node-dot';
        else if (zoomLevel <= BUBBLE_THRESHOLD) lodClass = 'node-bubble';

        const isHollow = zoomLevel > HOLLOW_THRESHOLD;
        const hollowClass = isHollow ? 'node-hollow' : '';

        const pri = { err: 3, warn: 2, ok: 1, idle: 0 };
        let wSt = n.status;
        if (isCol) {
            nodes.filter(c => c.parentId === n.id).forEach(c => {
                if ((pri[c.status] || 0) > (pri[wSt] || 0)) wSt = c.status;
            });
        }

        const el = document.createElement('div');
        const statusCls = { ok: 'ns-ok', warn: 'ns-warn', err: 'ns-err', idle: 'ns-idle' }[wSt] || 'ns-idle';

        el.className = 'flow-node ' + lodClass + ' ' + hollowClass + (selectedNode === n.id ? ' selected' : '') + (isCol ? ' node-collapsed' : '') + ' ' + statusCls;

        // Color dot mode specifically
        if (lodClass === 'node-dot') {
            const statusColor = { ok: 'var(--green)', warn: 'var(--orange)', err: 'var(--red)', idle: 'var(--text3)' }[wSt];
            el.style.color = statusColor;
            el.style.borderColor = statusColor;
        } else if (isCol) {
            el.style.borderColor = def.col + '66';
        }

        el.id = 'node-' + n.id;
        el.style.left = (n.x * zoomLevel + panX) + 'px';
        el.style.top = (n.y * zoomLevel + panY) + 'px';

        // Dynamic sizing based on zoom but respecting LOD
        if (lodClass === 'node-dot') {
            // Dots are fixed small size
        } else if (lodClass === 'node-bubble') {
            el.style.width = (60 * zoomLevel) + 'px';
            el.style.height = (60 * zoomLevel) + 'px';
        } else {
            el.style.width = (200 * zoomLevel) + 'px';
        }

        el.style.fontSize = Math.max(0.6, zoomLevel) + 'em';

        const myChildren = nodes.filter(c => c.parentId === n.id);
        const hasChildren = myChildren.length > 0;
        const colBtn = lodClass ? '' : '<button class="node-collapse-btn" title="' + (isCol ? 'Expandir' : 'Recolher') + '">' + (isCol ? '&#9658;' : '&#9660;') + '</button>';

        let bodyHtml = '';
        if (lodClass) {
            // Bubble or Dot specific content
            if (lodClass === 'node-bubble') {
                bodyHtml = `
                    <div class="node-header">
                        <div class="node-icon" style="color:${def.col}">${EMOJI[n.type] || def.icon}</div>
                        <span class="node-title">${n.name}</span>
                        <div class="node-status ${statusCls}"></div>
                    </div>
                `;
            }
        } else if (!isCol) {
            const mh = def.metrics.map(m => `<div class="node-metric"><span class="node-metric-key">${m[0]}</span><span class="node-metric-val">${m[1]}</span></div>`).join('');
            const th = def.tags.map(t => `<span class="node-tag ${t.b}" style="border:1px solid">${t.t}</span>`).join('');
            let metaHtml = '';
            if (n.type === 'host') {
                metaHtml = `
                    <div class="node-meta-row">
                        <span class="meta-tag blue">IP: ${n.ip || '10.0.0.' + (n.id % 255)}</span>
                        <span class="meta-tag orange">${n.os || 'Linux'}</span>
                    </div>`;
            }

            bodyHtml = `<div class="node-header">
                <div class="node-icon ${def.cls}" style="color:${def.col}">${EMOJI[n.type] || def.icon}</div>
                <div class="node-title-wrap">
                    <span class="node-title">${n.name}</span>
                    ${metaHtml}
                </div>
                ${colBtn}
                <div class="node-status ${statusCls}"></div>
              </div>
              <div class="node-body">${mh}</div><div class="node-footer">${th}</div>`;
        } else {
            let pills = '';
            if (hasChildren) {
                let ct = {};
                myChildren.forEach(c => { ct[c.type] = (ct[c.type] || 0) + 1; });
                pills = Object.keys(ct).map(type => {
                    const col = (NT[type] || NT.host).col;
                    return `<span class="summary-pill" style="color:${col};border-color:${col};background:${col}1a">${TYPE_ICONS[type] || 'o'} ${ct[type]}</span>`;
                }).join('');
            } else {
                pills = def.metrics.map(m => `<span class="summary-pill" style="color:${def.col};border-color:${def.col};background:${def.col}1a"><span style="opacity:.6;font-size:9px">${m[0]}</span> ${m[1]}</span>`).join('');
            }
            bodyHtml = `
              <div class="node-header">
                <div class="node-icon ${def.cls}" style="color:${def.col}">${EMOJI[n.type] || def.icon}</div>
                <span class="node-title">${n.name}</span>
                ${colBtn}
                <div class="node-status ${statusCls}"></div>
              </div>
              ${pills ? `<div class="node-summary">${pills}</div>` : ''}`;
        }

        el.innerHTML = `
          <div class="port port-in" data-node="${n.id}" data-side="in"></div>
          <div class="port port-out" data-node="${n.id}" data-side="out"></div>
          ${bodyHtml}`;

        if ((isCol || lodClass) && !bodyHtml.includes('summary-pill')) {
            const hdr = el.querySelector('.node-header');
            if (hdr) hdr.style.borderRadius = lodClass === 'node-bubble' ? '50%' : '12px';
        }

        // Node events (minimal for Dot mode)
        if (lodClass !== 'node-dot') {
            const btn = el.querySelector('.node-collapse-btn');
            if (btn) {
                btn.addEventListener('mousedown', e => e.stopPropagation());
                btn.addEventListener('click', e => { e.stopPropagation(); toggleCollapse(n.id); });
            }

            const pIn = el.querySelector('.port-in');
            const pOut = el.querySelector('.port-out');
            if (pIn && pOut) {
                pOut.addEventListener('mousedown', e => { e.stopPropagation(); startWiring(e, n.id, 'out'); });
                pIn.addEventListener('mousedown', e => { e.stopPropagation(); startWiring(e, n.id, 'in'); });
                pIn.addEventListener('mouseenter', () => { if (isWiring && wireFromNode !== n.id) pIn.classList.add('drop-target'); });
                pIn.addEventListener('mouseleave', () => pIn.classList.remove('drop-target'));
                pOut.addEventListener('mouseenter', () => { if (isWiring && wireFromNode !== n.id) pOut.classList.add('drop-target'); });
                pOut.addEventListener('mouseleave', () => pOut.classList.remove('drop-target'));
            }
        }

        el.addEventListener('mousedown', e => { if (isWiring) return; startNodeDrag(e, n.id); });
        el.addEventListener('click', e => { e.stopPropagation(); if (isWiring) return; selectNode(n.id); });
        el.addEventListener('mouseup', e => {
            if (!isWiring) return;
            e.stopPropagation();
            const tp = e.target.closest('.port');
            finishWiring(n.id, tp ? tp.dataset.side : (wireFromSide === 'out' ? 'in' : 'out'));
        });

        // Tooltip listeners
        el.addEventListener('mouseenter', e => {
            const tt = document.getElementById('node-tooltip');
            if (!tt) return;
            tt.querySelector('.tooltip-title').innerText = n.name;
            tt.querySelector('.tooltip-msg').innerText = NT[n.type].label;
            const statusNode = tt.querySelector('.tooltip-status');
            statusNode.innerText = wSt.toUpperCase();
            statusNode.style.color = { ok: 'var(--green)', warn: 'var(--orange)', err: 'var(--red)', idle: 'var(--text3)' }[wSt];
            tt.classList.add('visible');
        });
        el.addEventListener('mousemove', e => {
            const tt = document.getElementById('node-tooltip');
            if (!tt) return;
            tt.style.left = (e.clientX + 15) + 'px';
            tt.style.top = (e.clientY + 15) + 'px';
        });
        el.addEventListener('mouseleave', () => {
            const tt = document.getElementById('node-tooltip');
            if (tt) tt.classList.remove('visible');
        });

        canvas.appendChild(el);
    });
}

function portCenter(nodeId, side) {
    const n = nodes.find(x => x.id === nodeId);
    if (!n) return { x: 0, y: 0 };
    const aId = isHidden(n) ? n.parentId : nodeId;
    const a = nodes.find(x => x.id === aId);
    if (!a) return { x: 0, y: 0 };

    // Adjust size based on LOD
    let w = 200 * zoomLevel, h = 46 * zoomLevel;
    if (zoomLevel <= 0.4) {
        w = 16; h = 8; // Dot mode
    } else if (zoomLevel <= 0.7) {
        w = 60 * zoomLevel; h = 30 * zoomLevel; // Bubble mode
    }

    const nx = a.x * zoomLevel + panX, ny = a.y * zoomLevel + panY;
    return { x: side === 'out' ? nx + w : nx, y: ny + h };
}

function bezier(x1, y1, x2, y2) {
    const cx = (x1 + x2) / 2;
    return `M${x1},${y1} C${cx},${y1} ${cx},${y2} ${x2},${y2}`;
}

function renderConnections() {
    const svg = document.getElementById('connections-svg');
    const preview = document.getElementById('wire-preview');
    svg.innerHTML = '';
    if (preview) svg.appendChild(preview);

    const drawn = new Set();
    connections.forEach(c => {
        const fn = nodes.find(x => x.id === c.from);
        const tn = nodes.find(x => x.id === c.to);
        if (!fn || !tn) return;

        const vF = proxyId(c.from), vT = proxyId(c.to);
        if (vF === vT) return;
        const key = vF + '-' + vT;
        if (drawn.has(key)) return;
        drawn.add(key);

        const p1 = portCenter(c.from, 'out'), p2 = portCenter(c.to, 'in');
        const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
        const isProxy = (vF !== c.from || vT !== c.to);
        const isActive = c.active && !isProxy;
        const isSel = (selectedConn === c.id);

        const NS = 'http://www.w3.org/2000/svg';
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'conn-group');

        const hit = document.createElementNS(NS, 'path');
        hit.setAttribute('d', bezier(p1.x, p1.y, p2.x, p2.y));
        hit.setAttribute('fill', 'none');
        hit.setAttribute('stroke', 'transparent');
        hit.setAttribute('stroke-width', '20');
        hit.style.cursor = 'pointer';
        hit.addEventListener('click', e => {
            e.stopPropagation();
            if (!isWiring) { selectedConn = isSel ? null : c.id; renderConnections(); }
        });
        g.appendChild(hit);

        // If either node has error, use error-flow style
        const hasErr = (fn.status === 'err' || tn.status === 'err');
        const path = document.createElementNS(NS, 'path');
        path.setAttribute('d', bezier(p1.x, p1.y, p2.x, p2.y));
        const cls = 'connection-path' + (isActive ? ' active-flow' : '') + (hasErr ? ' error-flow' : '') + (isSel ? ' selected-conn' : '') + (isProxy ? ' conn-proxy' : '');
        path.setAttribute('class', cls);
        path.style.pointerEvents = 'none';

        // Scale connection thickness with zoom - thicker when zoomed in
        const baseWidth = isProxy ? 1.5 : (zoomLevel > 1 ? 4 : 2.5);
        path.style.strokeWidth = (baseWidth * Math.max(0.4, zoomLevel)) + 'px';
        if (zoomLevel < 0.4) path.style.opacity = '0.4';

        g.appendChild(path);

        const asz = 7, ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        const ax = p2.x - asz * Math.cos(ang), ay = p2.y - asz * Math.sin(ang);
        const b1x = ax - (asz / 2) * Math.sin(ang), b1y = ay + (asz / 2) * Math.cos(ang);
        const b2x = ax + (asz / 2) * Math.sin(ang), b2y = ay - (asz / 2) * Math.cos(ang);
        const arrow = document.createElementNS(NS, 'polygon');
        arrow.setAttribute('points', `${p2.x},${p2.y} ${b1x},${b1y} ${b2x},${b2y}`);
        arrow.setAttribute('fill', isActive ? '#00d4ff' : isSel ? '#f85149' : isProxy ? '#00d4ff55' : '#3a4250');
        arrow.style.pointerEvents = 'none';
        g.appendChild(arrow);

        const tg = document.createElementNS(NS, 'g');
        tg.setAttribute('class', 'conn-trash');
        tg.style.cursor = 'pointer';
        const circ = document.createElementNS(NS, 'circle');
        circ.setAttribute('cx', mx); circ.setAttribute('cy', my); circ.setAttribute('r', '10');
        circ.setAttribute('fill', '#1c2333');
        circ.setAttribute('stroke', isSel ? '#f85149' : '#30363d');
        circ.setAttribute('stroke-width', '1.5');
        tg.appendChild(circ);

        const ts = 0.55, tx = mx - 5 * ts, ty = my - 5.5 * ts;
        const ico = document.createElementNS(NS, 'g');
        ico.setAttribute('transform', `translate(${tx},${ty}) scale(${ts})`);
        ico.style.pointerEvents = 'none';
        const iF = isSel ? '#f85149' : '#8b949e';
        const mkRect = (x, y, w, h, rx) => {
            const r = document.createElementNS(NS, 'rect');
            r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', w); r.setAttribute('height', h); r.setAttribute('rx', rx || 0);
            r.setAttribute('fill', iF);
            return r;
        };
        ico.appendChild(mkRect(2, 2, 10, 2, 1));
        ico.appendChild(mkRect(5, 0.5, 4, 2, 0.7));
        ico.appendChild(mkRect(3, 4.5, 8, 7.5, 1));
        ['4.5', '7', '9.5'].forEach(lx => {
            const ln = document.createElementNS(NS, 'line');
            ln.setAttribute('x1', lx); ln.setAttribute('y1', '6'); ln.setAttribute('x2', lx); ln.setAttribute('y2', '11');
            ln.setAttribute('stroke', '#1c2333'); ln.setAttribute('stroke-width', '1');
            ico.appendChild(ln);
        });
        tg.appendChild(ico);
        g.appendChild(tg);

        g.addEventListener('mouseenter', () => {
            circ.setAttribute('fill', '#2a1515'); circ.setAttribute('stroke', '#f85149');
            ico.querySelectorAll('rect').forEach(r => r.setAttribute('fill', '#f85149'));
        });
        g.addEventListener('mouseleave', () => {
            circ.setAttribute('fill', '#1c2333'); circ.setAttribute('stroke', isSel ? '#f85149' : '#30363d');
            ico.querySelectorAll('rect').forEach(r => r.setAttribute('fill', isSel ? '#f85149' : '#8b949e'));
        });
        tg.addEventListener('click', e => {
            e.stopPropagation();
            if (isWiring) return;
            connections = connections.filter(x => x.id !== c.id);
            if (selectedConn === c.id) selectedConn = null;
            renderConnections();
            showNotif('Conexao removida', 'warn');
        });

        svg.appendChild(g);
    });

    if (isWiring) drawWirePreview();
}

function renderMinimap() {
    const cv = document.getElementById('minimapCanvas');
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 320, 200);
    ctx.fillStyle = '#161b22'; ctx.fillRect(0, 0, 320, 200);
    const sx = 320 / 1400, sy = 200 / 700;
    connections.forEach(c => {
        const f = nodes.find(x => x.id === c.from), t = nodes.find(x => x.id === c.to);
        if (!f || !t) return;
        ctx.strokeStyle = c.active ? '#00d4ff' : '#30363d'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo((f.x + 100) * sx, (f.y + 45) * sy); ctx.lineTo((t.x + 100) * sx, (t.y + 45) * sy); ctx.stroke();
    });
    nodes.filter(n => !isHidden(n)).forEach(n => {
        ctx.fillStyle = (NT[n.type] || NT.host).col;
        ctx.fillRect(n.x * sx, n.y * sy, 200 * sx, 50 * sy);
    });
    ctx.strokeStyle = 'rgba(0,212,255,.4)'; ctx.lineWidth = 1;
    const wrap = document.getElementById('canvasWrap');
    ctx.strokeRect((-panX / zoomLevel) * sx, (-panY / zoomLevel) * sy, (wrap.offsetWidth / zoomLevel) * sx, (wrap.offsetHeight / zoomLevel) * sy);
}

// WIRING
function startWiring(e, nodeId, side) {
    e.preventDefault(); e.stopPropagation();
    isWiring = true; wireFromNode = nodeId; wireFromSide = side;
    wireMouseX = e.clientX; wireMouseY = e.clientY;
    document.getElementById('canvasWrap').classList.add('canvas-wiring');
    const svg = document.getElementById('connections-svg');
    if (!document.getElementById('wire-preview')) {
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('id', 'wire-preview'); svg.appendChild(p);
    }
    drawWirePreview();
}

function drawWirePreview() {
    const p = document.getElementById('wire-preview');
    if (!p || !isWiring) return;
    const rect = document.getElementById('canvasWrap').getBoundingClientRect();
    const mx = wireMouseX - rect.left, my = wireMouseY - rect.top;
    const o = portCenter(wireFromNode, wireFromSide);
    const x1 = wireFromSide === 'out' ? o.x : mx, y1 = wireFromSide === 'out' ? o.y : my;
    const x2 = wireFromSide === 'out' ? mx : o.x, y2 = wireFromSide === 'out' ? my : o.y;
    p.setAttribute('d', bezier(x1, y1, x2, y2)); p.style.display = '';
}

function finishWiring(targetId, targetSide) {
    if (!isWiring) return;
    const fromId = wireFromNode, fromSide = wireFromSide;
    cancelWiring();
    if (targetId === fromId) return;
    const from = fromSide === 'out' ? fromId : targetId;
    const to = fromSide === 'out' ? targetId : fromId;
    if (connections.find(c => c.from === from && c.to === to)) { showNotif('Conexao ja existe', 'warn'); return; }
    const id = connCounter++;
    connections.push({ id, from, to });
    renderAll();
    saveToLocal();
    const fn = nodes.find(x => x.id === from), tn = nodes.find(x => x.id === to);
    showNotif(`Conectado: ${fn ? fn.name : '?'} > ${tn ? tn.name : '?'}`, 'ok');
}

function cancelWiring() {
    isWiring = false; wireFromNode = null; wireFromSide = null;
    document.getElementById('canvasWrap').classList.remove('canvas-wiring');
    const p = document.getElementById('wire-preview'); if (p) p.style.display = 'none';
    document.querySelectorAll('.port.drop-target').forEach(x => x.classList.remove('drop-target'));
}

// DRAG/PAN
function startNodeDrag(e, nodeId) {
    if (currentTool === 'pan') return;
    e.stopPropagation();
    isDragging = true; dragNodeId = nodeId;
    const n = nodes.find(x => x.id === nodeId);
    dragOffX = (e.clientX - panX) / zoomLevel - n.x;
    dragOffY = (e.clientY - panY) / zoomLevel - n.y;
}

// Global Mouse Events
document.addEventListener('mousemove', e => {
    if (isWiring) { wireMouseX = e.clientX; wireMouseY = e.clientY; drawWirePreview(); return; }
    if (isDragging && dragNodeId != null) {
        const n = nodes.find(x => x.id === dragNodeId);
        let rawX = (e.clientX - panX) / zoomLevel - dragOffX;
        let rawY = (e.clientY - panY) / zoomLevel - dragOffY;
        // Snap to grid (20px)
        n.x = Math.round(rawX / 20) * 20;
        n.y = Math.round(rawY / 20) * 20;
        renderAll();
    }
    if (isPanning) { panX += e.clientX - panStartX; panY += e.clientY - panStartY; panStartX = e.clientX; panStartY = e.clientY; renderAll(); }
});

document.addEventListener('mouseup', () => {
    if (isWiring) { if (!event.target.closest('.flow-node')) cancelWiring(); return; }
    if (isDragging || isPanning) saveToLocal();
    isDragging = false; dragNodeId = null; isPanning = false;
});

// UI HELPERS
function zoom(d) {
    zoomLevel = Math.max(0.3, Math.min(2, zoomLevel + d));
    document.getElementById('zoomDisplay').textContent = Math.round(zoomLevel * 100) + '%';
    renderAll();
}

function resetZoom() { zoomLevel = 1; panX = 0; panY = 0; document.getElementById('zoomDisplay').textContent = '100%'; renderAll(); }

function selectNode(nodeId) {
    selectedNode = nodeId;
    const n = nodes.find(x => x.id === nodeId);
    const def = NT[n.type] || NT.host;
    renderNodes();

    const icon = document.getElementById('panelIcon');
    icon.className = 'panel-node-icon ' + def.cls;
    icon.style.color = def.col;
    icon.innerHTML = EMOJI[n.type] || def.icon;

    document.getElementById('panelTitle').textContent = n.name;
    document.getElementById('panelType').textContent = def.label + ' \u00B7 Config';

    renderConfigTab(n);
    document.getElementById('sidebarRight').classList.remove('collapsed');
}

function renderConfigTab(n) {
    const tab = document.getElementById('tab-config');
    let fields = `
        <div class="field-group">
            <div class="field-label">Nome Visivel</div>
            <input class="field-input" id="cfgName" value="${n.name || ''}" oninput="updateNodeData(${n.id}, 'name', this.value)">
        </div>`;

    if (n.type === 'host') {
        fields += `
            <div class="field-group">
                <div class="field-label">Hostname (DNS/IP)</div>
                <input class="field-input" value="${n.hostname || ''}" oninput="updateNodeData(${n.id}, 'hostname', this.value)">
            </div>
            <div class="field-group">
                <div class="field-label">Grupos</div>
                <input class="field-input" placeholder="Templates/Operating Systems..." value="${n.groups || ''}" oninput="updateNodeData(${n.id}, 'groups', this.value)">
            </div>
            <div class="field-group">
                <div class="field-label">Interface</div>
                <div style="display:flex;gap:4px">
                    <select class="field-select field-input" style="width:70px"><option>Agent</option><option>SNMP</option></select>
                    <input class="field-input" placeholder="127.0.0.1" value="${n.ip || ''}" oninput="updateNodeData(${n.id}, 'ip', this.value)">
                    <input class="field-input" style="width:60px" value="${n.port || '10050'}" oninput="updateNodeData(${n.id}, 'port', this.value)">
                </div>
            </div>
            <div class="field-group">
                <div class="field-label">Acesso Remoto (Links)</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">
                    <input class="field-input" placeholder="SSH Link" value="${n.ssh || ''}" oninput="updateNodeData(${n.id}, 'ssh', this.value)">
                    <input class="field-input" placeholder="RDP Link" value="${n.rdp || ''}" oninput="updateNodeData(${n.id}, 'rdp', this.value)">
                </div>
                <input class="field-input" style="margin-top:4px" placeholder="Ansible Playbook Path" value="${n.ansible || ''}" oninput="updateNodeData(${n.id}, 'ansible', this.value)">
            </div>`;
    } else if (n.type === 'item') {
        fields += `
            <div class="field-group">
                <div class="field-label">Chave (Key)</div>
                <input class="field-input" value="${n.key || 'system.cpu.util'}" oninput="updateNodeData(${n.id}, 'key', this.value)">
            </div>
            <div class="field-group">
                <div class="field-label">Intervalo de Atualizacao</div>
                <input class="field-input" value="${n.delay || '1m'}" oninput="updateNodeData(${n.id}, 'delay', this.value)">
            </div>
            <div class="field-group">
                <div class="field-label">Tipo de Informacao</div>
                <select class="field-select field-input" onchange="updateNodeData(${n.id}, 'value_type', this.value)">
                    <option value="0" ${n.value_type == 0 ? 'selected' : ''}>Numerico (float)</option>
                    <option value="3" ${n.value_type == 3 ? 'selected' : ''}>Numerico (inteiro)</option>
                    <option value="1" ${n.value_type == 1 ? 'selected' : ''}>Caracter</option>
                    <option value="4" ${n.value_type == 4 ? 'selected' : ''}>Texto</option>
                </select>
            </div>`;
    } else if (n.type === 'trigger') {
        fields += `
            <div class="field-group">
                <div class="field-label">Expressao</div>
                <textarea class="field-input" style="height:60px;resize:none" oninput="updateNodeData(${n.id}, 'expression', this.value)">${n.expression || 'last(/host/key)>90'}</textarea>
            </div>
            <div class="field-group">
                <div class="field-label">Severidade</div>
                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px">
                    ${['Info', 'Aviso', 'Medio', 'Alto', 'Desastre'].map(s => `
                        <button class="btn btn-ghost" style="padding:4px;font-size:9px;${n.severity === s ? 'border-color:var(--accent);color:var(--accent);background:var(--accent)1a' : ''}" onclick="updateNodeData(${n.id}, 'severity', '${s}'); renderConfigTab(nodes.find(x=>x.id===${n.id}))">${s}</button>
                    `).join('')}
                </div>
            </div>`;
    } else {
        fields += `
            <div class="field-group">
                <div class="field-label">Configuracao Adicional</div>
                <input class="field-input" value="${n.extra || ''}" oninput="updateNodeData(${n.id}, 'extra', this.value)">
            </div>`;
    }

    fields += `
        <div style="display:flex;gap:8px;margin-top:16px">
            <button class="btn btn-ghost" id="btnTestConfig" style="flex:1;justify-content:center" onclick="showNotif('Teste iniciado...','warn')">&#129514; Testar</button>
            <button class="btn btn-primary" id="btnSaveConfig" style="flex:1;justify-content:center" onclick="showNotif('Configuracao salva','ok')">&#128190; Salvar</button>
        </div>`;

    tab.innerHTML = fields;
}

window.updateNodeData = (nodeId, field, val) => {
    const n = nodes.find(x => x.id === nodeId);
    if (n) {
        n[field] = val;
        if (field === 'name') {
            document.getElementById('panelTitle').textContent = val;
            renderNodes();
        }
        saveToLocal();
    }
};

function closePanel() {
    stopLogStream();
    stopMetrics();
    selectedNode = null;
    document.getElementById('sidebarRight').classList.add('collapsed');
    renderNodes();
}

function showNotif(msg, type) {
    const c = document.getElementById('notifContainer');
    const el = document.createElement('div');
    el.className = 'notif notif-' + (type || 'ok');
    const icons = { ok: '&#10003;', warn: '&#9888;', err: '&#10005;' };
    const cols = { ok: 'var(--green)', warn: 'var(--orange)', err: 'var(--red)' };
    el.innerHTML = `<span style="color:${cols[type]};font-weight:700">${icons[type]}</span> ${msg}`;
    c.appendChild(el); setTimeout(() => el.remove(), 3000);
}

function stopLogStream() { /* Mock */ }
function stopMetrics() { /* Mock */ }

// ── AI CHAT ────────────────────────────────────────────
let aiHistory = [];   // per-node chat history keyed by nodeId
let aiNodeId = null; // currently open node

const AI_CHIPS = {
    host: ['Analisar saude', 'Ver CPU 24h', 'Listar processos top', 'Verificar disco', 'Reiniciar servico'],
    trigger: ['Por que disparou?', 'Historico de eventos', 'Ajustar threshold', 'Silenciar 1h', 'Criar acao'],
    script: ['Ver ultimo output', 'Executar agora', 'Ver codigo', 'Depurar erro', 'Agendar execucao'],
    condition: ['Testar expressao', 'Ver ramificacoes', 'Otimizar logica', 'Adicionar ramo', 'Ver historico'],
    action: ['Executar acao', 'Ver resultado', 'Configurar retry', 'Ver log', 'Desativar'],
    webhook: ['Testar endpoint', 'Ver payload', 'Ver resposta', 'Adicionar header', 'Ver historico'],
    notify: ['Enviar teste', 'Ver destinatarios', 'Editar template', 'Ver entregas', 'Configurar retry'],
    item: ['Ver valor atual', 'Grafico 24h', 'Comparar baseline', 'Ver tendencia', 'Exportar dados'],
};

function buildSystemPrompt(n) {
    const def = NT[n.type] || NT.host;
    const conns = connections.filter(c => c.from === n.id || c.to === n.id);
    const connNames = conns.map(c => {
        const other = nodes.find(x => x.id === (c.from === n.id ? c.to : c.from));
        return other ? (c.from === n.id ? '-> ' : '<- ') + other.name + ' (' + other.type + ')' : '';
    }).filter(Boolean).join(', ');

    return `Voce e um assistente especializado em Zabbix e automacao de infraestrutura. Responda sempre em portugues, de forma concisa e tecnica. Node selecionado: "${n.name}" (tipo: ${def.label}, status: ${n.status}).${connNames ? ' Conexoes: ' + connNames + '.' : ''} Quando solicitado um grafico, inclua no final da resposta uma linha especial: CHART:titulo:val1,val2,val3,val4,val5,val6 com 6 numeros separados por virgula. Quando executar um comando, inclua: CMD:descricao:output simulado do comando. Use markdown simples (codigo com backticks, negrito com **). Seja direto.`;
}

function initAiTab(nodeId) {
    aiNodeId = nodeId;
    if (!aiHistory[nodeId]) aiHistory[nodeId] = [];
    const n = nodes.find(x => x.id === nodeId);
    if (!n) return;

    const chips = AI_CHIPS[n.type] || AI_CHIPS.host;
    const wrap = document.getElementById('ai-chat-wrap');
    wrap.innerHTML = `
    <div class="ai-chat-outer">
      <div class="ai-chat-msgs" id="aiMsgs"></div>
      <div class="ai-chip-row" id="aiChips">
        ${chips.map(c => `<span class="ai-chip" onclick="window.sendAiChip(this)">${c}</span>`).join('')}
      </div>
      <div class="ai-input-row">
        <textarea class="ai-input" id="aiInput" placeholder="Pergunte sobre este no..." rows="1"></textarea>
        <button class="ai-send" id="aiSendBtn" title="Enviar">&#9658;</button>
      </div>
    </div>`;

    const input = document.getElementById('aiInput');
    input.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendAiMsg(); } };
    document.getElementById('aiSendBtn').onclick = () => sendAiMsg();

    const hist = aiHistory[nodeId];
    hist.forEach(m => appendAiBubble(m.role, m.content, false));

    if (hist.length === 0) {
        const def = NT[n.type] || NT.host;
        appendAiBubble('assistant', `Ola! Sou seu assistente para o no **${n.name}** (${def.label}).\nStatus atual: **${n.status.toUpperCase()}**. Como posso ajudar?`, false);
    }
    scrollAiChat();
}

window.sendAiChip = (el) => sendAiMsg(el.textContent);

function sendAiMsg(text) {
    const input = document.getElementById('aiInput');
    const msg = (text || (input ? input.value.trim() : '')).trim();
    if (!msg || aiNodeId == null) return;
    if (input) input.value = '';

    const n = nodes.find(x => x.id === aiNodeId);
    if (!n) return;

    if (!aiHistory[aiNodeId]) aiHistory[aiNodeId] = [];
    aiHistory[aiNodeId].push({ role: 'user', content: msg });
    appendAiBubble('user', msg, false);

    const btn = document.getElementById('aiSendBtn');
    if (btn) btn.disabled = true;

    const thinkId = appendAiBubble('assistant', 'Analisando...', true);
    scrollAiChat();

    const messages = aiHistory[aiNodeId].map(m => ({ role: m.role, content: m.content }));

    fetch('/api/generate-flow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            system: buildSystemPrompt(n),
            messages: messages
        })
    })
        .then(r => r.json())
        .then(data => {
            const reply = (data.content && data.content[0] && data.content[0].text) ? data.content[0].text : 'Erro na resposta da IA.';
            aiHistory[aiNodeId].push({ role: 'assistant', content: reply });
            removeAiBubble(thinkId);
            appendAiBubble('assistant', reply, false);
            scrollAiChat();
            if (btn) btn.disabled = false;
        })
        .catch(err => {
            removeAiBubble(thinkId);
            appendAiBubble('assistant', 'Erro ao conectar com a IA: ' + err.message, false);
            scrollAiChat();
            if (btn) btn.disabled = false;
        });
}

let aiBubbleCounter = 0;
function appendAiBubble(role, text, thinking) {
    const msgs = document.getElementById('aiMsgs');
    if (!msgs) return null;
    const id = 'aib-' + (++aiBubbleCounter);

    let chartHtml = '';
    let cmdHtml = '';
    let displayText = text;

    const chartMatch = text.match(/CHART:([^:]+):([0-9.,]+)/);
    if (chartMatch) {
        displayText = displayText.replace(/CHART:[^\n]+/, '').trim();
        chartHtml = buildAiChart(chartMatch[1], chartMatch[2].split(',').map(Number));
    }

    const cmdMatch = text.match(/CMD:([^:]+):([\s\S]+)/);
    if (cmdMatch) {
        displayText = displayText.replace(/CMD:[^\n]*/g, '').trim();
        cmdHtml = `<div class="ai-chart-wrap" style="margin-top:6px">
      <div class="ai-chart-title">&#9881; COMANDO: ${cmdMatch[1]}</div>
      <pre style="margin:0;font-size:10px;color:var(--green);overflow-x:auto">$ ${cmdMatch[2].trim()}</pre>
      </div>`;
    }

    const div = document.createElement('div');
    div.className = 'ai-msg ' + role;
    div.id = id;
    div.innerHTML = `
    <div class="ai-bubble${thinking ? ' thinking' : ''}">
      ${formatAiText(displayText)}
      ${chartHtml}
      ${cmdHtml}
    </div>
    <span class="ai-bubble-tag">${role === 'user' ? 'Voce' : 'IA \u00B7 Zabbix'}</span>`;

    msgs.appendChild(div);
    return id;
}

function removeAiBubble(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
}

function scrollAiChat() {
    const msgs = document.getElementById('aiMsgs');
    if (msgs) msgs.scrollTop = msgs.scrollHeight;
}

function formatAiText(text) {
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
    text = text.replace(/```[\w\s]*?([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
    text = text.replace(/\n/g, '<br>');
    return text;
}

function buildAiChart(title, vals) {
    const max = Math.max(...vals) || 1;
    const w = 240, h = 60, pts = [];
    vals.forEach((v, i) => {
        const x = (i / (vals.length - 1)) * w;
        const y = h - (v / max) * (h - 6) - 3;
        pts.push(x + ',' + y);
    });
    const polyline = pts.join(' ');
    const area = pts[0] + ' ' + polyline + ' ' + w + ',' + h + ' 0,' + h;
    const col = '#00d4ff';
    return `<div class="ai-chart-wrap">
    <div class="ai-chart-title">${title}</div>
    <svg width="100%" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <defs><linearGradient id="aicg${aiBubbleCounter}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${col}" stop-opacity=".3"/><stop offset="100%" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>
      <polygon points="${area}" fill="url(#aicg${aiBubbleCounter})" />
      <polyline points="${polyline}" fill="none" stroke="${col}" stroke-width="2"/>
      ${vals.map((v, i) => {
        const x = (i / (vals.length - 1)) * w, y = h - (v / max) * (h - 6) - 3;
        return `<circle cx="${x}" cy="${y}" r="3" fill="${col}"/><text x="${x}" y="${y - 7}" font-size="8" fill="${col}" text-anchor="middle">${v}</text>`;
    }).join('')}
    </svg>
    </div>`;
}

// ── LOGS ───────────────────────────────────────────────
let logData = {};          // nodeId -> array of log entries
let logStreamInterval = null;
let logStreaming = false;
let logFilterLevel = 'ALL';
let logFilterText = '';
let logNodeId = null;

const LOG_TEMPLATES = {
    host: [
        { level: 'OK', tag: 'AGENT', msgs: ['Agent ping OK ({host})', 'Interface check passed', 'ICMP response 2ms'] },
        { level: 'INFO', tag: 'ITEM', msgs: ['system.cpu.util: {val}%', 'vm.memory.size: {mem}MB free', 'vfs.fs.size[/]: {disk}% used'] },
        { level: 'WARN', tag: 'PERF', msgs: ['CPU spike detectado: {val}%', 'Load average: {load}', 'Memory pressure: {mem}%'] },
        { level: 'ERR', tag: 'TRIGGER', msgs: ['CPU > 90%: {val}%', 'Disco critico: {disk}%', 'Memoria insuficiente: {mem}MB'] },
    ],
    trigger: [
        { level: 'ERR', tag: 'FIRE', msgs: ['Trigger disparado: {val}%', 'Condicao VERDADEIRA: last()={val}', 'Problema aberto #48{n}'] },
        { level: 'OK', tag: 'RESOLVE', msgs: ['Trigger resolvido', 'Condicao FALSA: last()={val}', 'Problema fechado #48{n}'] },
        { level: 'INFO', tag: 'EVAL', msgs: ['Avaliando expressao...', 'Resultado: {val}%', 'Proximo check: 30s'] },
        { level: 'WARN', tag: 'FLAP', msgs: ['Flapping detectado (3x)', 'Supressao ativa por 5min'] },
    ],
    script: [
        { level: 'INFO', tag: 'START', msgs: ['Iniciando clear_cache.sh', 'PID {n} criado', 'Timeout: 30s'] },
        { level: 'OK', tag: 'OUTPUT', msgs: ['Cache limpo: {mem}MB liberados', 'Exit code: 0', 'Duracao: {val}s'] },
        { level: 'ERR', tag: 'ERROR', msgs: ['Exit code: 1', 'Stderr: permission denied', 'Retry 1/3'] },
        { level: 'WARN', tag: 'SLOW', msgs: ['Execucao lenta: {val}s', 'CPU usage durante script: {val}%'] },
    ],
    condition: [
        { level: 'INFO', tag: 'EVAL', msgs: ['Avaliando: cpu < 70%', 'Valor atual: {val}%', 'Ramo: {branch}'] },
        { level: 'OK', tag: 'TRUE', msgs: ['Condicao VERDADEIRA -> Sim', 'Fluxo redirecionado'] },
        { level: 'WARN', tag: 'FALSE', msgs: ['Condicao FALSA -> Nao', 'Ramo alternativo ativado'] },
    ],
    action: [
        { level: 'INFO', tag: 'RUN', msgs: ['Executando acao Zabbix', 'API call: event.acknowledge', 'Payload enviado'] },
        { level: 'OK', tag: 'DONE', msgs: ['Evento #48{n} acknowledged', 'Problema fechado', 'Notificacao enviada'] },
        { level: 'ERR', tag: 'FAIL', msgs: ['API error 403: sem permissao', 'Timeout na API Zabbix', 'Retry 2/3'] },
    ],
    webhook: [
        { level: 'INFO', tag: 'REQ', msgs: ['POST /api/alert HTTP/1.1', 'Headers: Content-Type: application/json', 'Body: {val} bytes'] },
        { level: 'OK', tag: 'RESP', msgs: ['HTTP 200 OK ({val}ms)', 'Response: {"status":"ok"}', 'Webhook entregue'] },
        { level: 'ERR', tag: 'FAIL', msgs: ['HTTP 503 Service Unavailable', 'Connection timeout (5s)', 'Retry 1/3'] },
        { level: 'WARN', tag: 'SLOW', msgs: ['Latencia alta: {val}ms', 'Rate limit: 80% do limite'] },
    ],
    notify: [
        { level: 'INFO', tag: 'SEND', msgs: ['Enviando para #ops', 'Template: AlertaZabbix', 'Destinatarios: 3'] },
        { level: 'OK', tag: 'DELIV', msgs: ['Mensagem entregue ao Slack', 'Email enviado para ops@empresa.com', 'SMS: +55119****{n}'] },
        { level: 'ERR', tag: 'FAIL', msgs: ['Slack webhook inativo', 'Email bounce: caixa cheia', 'SMS falhou: sem credito'] },
    ],
    item: [
        { level: 'INFO', tag: 'COLLECT', msgs: ['Coletando system.cpu.util', 'Agent query OK', 'Intervalo: 60s'] },
        { level: 'OK', tag: 'VALUE', msgs: ['cpu.util = {val}%', 'Valor armazenado no DB', 'Trend atualizado'] },
        { level: 'WARN', tag: 'NODATA', msgs: ['Sem dados por 3min', 'Agent timeout', 'Verificando conectividade'] },
    ],
};

function rndInt(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
function rndItem(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function fillTemplate(msg) {
    return msg.replace('{val}', rndInt(55, 98)).replace('{mem}', rndInt(200, 3800)).replace('{disk}', rndInt(60, 95)).replace('{load}', (Math.random() * 3 + 0.5).toFixed(2)).replace('{n}', rndInt(10, 99)).replace('{branch}', Math.random() > .5 ? 'SIM' : 'NAO').replace('{host}', 'web-srv-' + rndInt(1, 9));
}

function initLogsTab(nodeId) {
    logNodeId = nodeId;
    if (!logData[nodeId]) logData[nodeId] = [];
    applyLogFilter(); updateLogCount();
    document.getElementById('logStreamBtn').onclick = toggleLogStream;
    document.getElementById('btnClearLogs').onclick = clearLogs;
    document.getElementById('logFilterText').oninput = e => { logFilterText = e.target.value.toLowerCase(); applyLogFilter(); };
    document.querySelectorAll('.log-chip').forEach(c => {
        c.onclick = () => setLogChip(c);
    });
}

function setLogChip(el) {
    document.querySelectorAll('.log-chip').forEach(c => c.classList.remove('active'));
    el.classList.add('active');
    logFilterLevel = el.dataset.level;
    applyLogFilter();
}

function addLog(level, msg) {
    if (logNodeId == null) return;
    const entry = { id: Date.now() + Math.random(), time: new Date().toLocaleTimeString([], { hour12: false }), level, msg };
    if (!logData[logNodeId]) logData[logNodeId] = [];
    logData[logNodeId].unshift(entry);
    if (logData[logNodeId].length > 100) logData[logNodeId].pop();

    if (selectedNode === logNodeId && document.getElementById('tab-logs').style.display !== 'none') {
        const el = createLogEl(entry);
        el.classList.add('log-new');
        const list = document.getElementById('logList');
        list.prepend(el);
        applyLogFilter(); updateLogCount();
    }
}

function createLogEl(e) {
    const div = document.createElement('div');
    div.className = 'log-entry';
    div.dataset.level = e.level;
    div.innerHTML = `<span class="log-time">${e.time}</span><span class="log-status log-${e.level.toLowerCase()}">${e.level}</span><span class="log-msg">${e.msg}</span>`;
    return div;
}

function applyLogFilter() {
    const list = document.getElementById('logList');
    if (!list || logNodeId == null) return;
    const data = logData[logNodeId] || [];
    list.innerHTML = '';
    data.forEach(e => {
        const matchLevel = logFilterLevel === 'ALL' || e.level === logFilterLevel;
        const matchText = !logFilterText || e.msg.toLowerCase().includes(logFilterText);
        if (matchLevel && matchText) list.appendChild(createLogEl(e));
    });
    updateLogCount();
}

function updateLogCount() {
    const count = document.getElementById('logList')?.children.length || 0;
    const el = document.getElementById('logCount');
    if (el) el.textContent = `${count} entradas`;
}

function toggleLogStream() {
    logStreaming = !logStreaming;
    const btn = document.getElementById('logStreamBtn');
    btn.classList.toggle('streaming', logStreaming);
    btn.textContent = logStreaming ? '\u2588 Stop' : '\u25B6 Stream';
    if (logStreaming) {
        logStreamInterval = setInterval(() => {
            const n = nodes.find(x => x.id === logNodeId);
            if (!n) return;
            const tpl = rndItem(LOG_TEMPLATES[n.type] || LOG_TEMPLATES.host);
            addLog(tpl.level, `[${tpl.tag}] ${fillTemplate(rndItem(tpl.msgs))}`);
        }, 1500);
    } else {
        clearInterval(logStreamInterval);
    }
}

function clearLogs() { logData[logNodeId] = []; applyLogFilter(); }

// ── METRICS ──────────────────────────────────────────
let metricsInterval = null;
function initMetricsTab(nodeId) {
    if (metricsInterval) clearInterval(metricsInterval);
    const n = nodes.find(x => x.id === nodeId);
    const wrap = document.getElementById('metricsWrap');
    if (!n || !wrap) return;

    const tpls = METRIC_TEMPLATES[n.type] || METRIC_TEMPLATES.host;
    const kpiHtml = tpls.map((t, i) => `
        <div class="mx-kpi" style="border-top: 2px solid ${t.color}">
            <div class="mx-kpi-val" id="mx-v${i}">--</div>
            <div class="mx-kpi-label">${t.label} ${t.unit ? `(${t.unit})` : ''}</div>
        </div>
    `).join('');

    wrap.innerHTML = `
    <div class="mx-wrap">
      <div class="mx-section">
        <div class="mx-section-title">Indicadores Tempo Real</div>
        <div class="mx-kpi-row" style="grid-template-columns: repeat(${Math.min(tpls.length, 2)}, 1fr)">
          ${kpiHtml}
        </div>
      </div>
      <div class="mx-chart-wrap">
        <div class="mx-chart-header"><div class="mx-chart-title">Historico (Live)</div></div>
        <svg width="100%" height="100" id="mx-svg"></svg>
      </div>
    </div>`;

    const history = tpls.map(() => []);
    metricsInterval = setInterval(() => {
        tpls.forEach((t, i) => {
            const spike = (simulationActive && Math.random() > 0.8) ? 30 : 0;
            const val = rndInt(t.range[0], t.range[1]) + spike;
            const el = document.getElementById(`mx-v${i}`);
            if (el) {
                el.textContent = val + (t.unit || '');
                el.style.color = (val > t.range[1] * 0.9) ? 'var(--red)' : '';
            }
            history[i].push(val);
            if (history[i].length > 20) history[i].shift();
        });
        updateMetricsChart(history, tpls);
    }, 1500);
}

// ── SIMULATION MODE (FINAL PRODUCT EXPERIENCE) ─────────
let simulationActive = false;
let simulationInterval = null;
let scenarioStep = 0;

function toggleSimulation() {
    simulationActive = !simulationActive;
    showNotif(simulationActive ? 'Modo Mockup Ativado' : 'Modo Mockup Desativado', simulationActive ? 'ok' : 'warn');
    const btn = document.getElementById('btnMockup');
    if (btn) btn.classList.toggle('active', simulationActive);

    if (simulationActive) {
        scenarioStep = 0;
        startSimulation();
    } else {
        clearInterval(simulationInterval);
    }
}

function startSimulation() {
    simulationInterval = setInterval(() => {
        runScenarioStep();
    }, 4500);
}

function runScenarioStep() {
    // A structured scenario for demo purposes
    const hostNode = nodes.find(n => n.type === 'host') || nodes[0];
    const triggerNode = nodes.find(n => n.type === 'trigger') || nodes[1];

    if (!hostNode || !triggerNode) return;

    switch (scenarioStep) {
        case 0:
            hostNode.status = 'err';
            addLog(hostNode.id, 'CRITICAL', 'CPU Load too high on ' + hostNode.name);
            showNotif('Incidente iniciado em ' + hostNode.name, 'err');
            break;
        case 1:
            triggerNode.status = 'err';
            addLog(triggerNode.id, 'PROBLEM', 'Trigger High CPU Utilization fired');
            break;
        case 2:
            if (!aiHistory[hostNode.id]) aiHistory[hostNode.id] = [];
            aiHistory[hostNode.id].push({ role: 'assistant', content: "Analisando causa raiz... Identificado processo zabbix_agentd consumindo 98% de CPU." });
            if (hostNode.id === aiNodeId) appendAiBubble('assistant', aiHistory[hostNode.id].at(-1).content, false);
            break;
        case 3:
            aiHistory[hostNode.id].push({ role: 'assistant', content: "Iniciando auto-remediacao: Reiniciando servico..." });
            if (hostNode.id === aiNodeId) appendAiBubble('assistant', aiHistory[hostNode.id].at(-1).content, false);
            addLog(hostNode.id, 'INFO', 'Systemd service restarted');
            break;
        case 4:
            hostNode.status = 'ok';
            triggerNode.status = 'ok';
            addLog(hostNode.id, 'RESOLVED', 'CPU Load normalized');
            showNotif('Incidente resolvido automaticamente', 'ok');
            scenarioStep = -1; // Reset loop
            break;
    }
    scenarioStep++;
    renderAll();
}

window.toggleSimulation = toggleSimulation;

function updateMetricsChart(history, tpls) {
    const svg = document.getElementById('mx-svg');
    if (!svg) return;
    const w = svg.clientWidth, h = 100;
    svg.innerHTML = '';

    history.forEach((data, seriesIdx) => {
        if (data.length < 2) return;
        const t = tpls[seriesIdx];
        const max = t.range[1];
        const pts = data.map((v, i) => {
            const x = (i / (data.length - 1)) * w;
            const y = h - (v / max) * (h - 20) - 10;
            return `${x},${y}`;
        });

        const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        poly.setAttribute('points', pts.join(' '));
        poly.setAttribute('fill', 'none');
        poly.setAttribute('stroke', t.color);
        poly.setAttribute('stroke-width', '2');
        poly.setAttribute('class', 'conn-active');
        svg.appendChild(poly);
    });
}

// ── AI BUILDER ────────────────────────────────────────
// ── EVENT BINDINGS ────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    initFlow();

    document.getElementById('toolSelect').onclick = () => setTool('select');
    document.getElementById('toolPan').onclick = () => setTool('pan');
    document.getElementById('zoomIn').onclick = () => zoom(0.1);
    document.getElementById('zoomOut').onclick = () => zoom(-0.1);
    document.getElementById('zoomReset').onclick = resetZoom;
    document.getElementById('btnCollapseAll').onclick = collapseAll;
    document.getElementById('btnClearCanvas').onclick = clearCanvas;
    document.getElementById('btnAutoLayout').onclick = autoLayout;
    document.getElementById('btnRunFlow').onclick = runFlow;
    document.getElementById('btnLiveMode').onclick = toggleLiveMode;
    document.getElementById('btnClosePanel').onclick = closePanel;
    document.getElementById('btnAiBuilder').onclick = () => document.getElementById('aibModal').classList.add('open');
    document.getElementById('btnCloseAiBuilder').onclick = () => document.getElementById('aibModal').classList.remove('open');
    document.getElementById('btnSave').onclick = () => showNotif('Fluxo salvo', 'ok');
    document.getElementById('btnSaveConfig').onclick = () => showNotif('Configuracao salva', 'ok');
    document.getElementById('btnTestConfig').onclick = () => showNotif('Teste simulado', 'warn');

    document.getElementById('canvasWrap').addEventListener('mousedown', e => {
        if (isWiring) { cancelWiring(); return; }
        const onBg = e.target.id === 'canvasWrap' || e.target.id === 'canvas' || e.target.tagName === 'svg';
        if (onBg || currentTool === 'pan') {
            isPanning = true; panStartX = e.clientX; panStartY = e.clientY;
            if (onBg && currentTool === 'select') { selectedNode = null; selectedConn = null; closePanel(); renderNodes(); renderConnections(); }
        }
    });

    document.getElementById('canvasWrap').addEventListener('wheel', e => {
        e.preventDefault(); zoom(e.deltaY > 0 ? -0.05 : 0.05);
    }, { passive: false });

    document.querySelectorAll('.palette-node').forEach(el => {
        el.onclick = () => addNode(el.dataset.type);
    });

    document.getElementById('searchNodes').oninput = e => filterPalette(e.target.value);

    document.querySelectorAll('.panel-tab').forEach(tab => {
        tab.onclick = () => {
            switchTab(tab, tab.dataset.tab);
            if (tab.dataset.tab === 'ai') initAiTab(selectedNode);
            if (tab.dataset.tab === 'logs') initLogsTab(selectedNode);
            if (tab.dataset.tab === 'metrics') initMetricsTab(selectedNode);
        };
    });
});

function setTool(t) {
    currentTool = t;
    document.getElementById('toolSelect').classList.toggle('active', t === 'select');
    document.getElementById('toolPan').classList.toggle('active', t === 'pan');
    document.getElementById('canvasWrap').style.cursor = t === 'pan' ? 'grab' : 'default';
}

function addNode(type) {
    addCtr++;
    const def = NT[type] || NT.host;
    const id = nodeCounter++;

    // Better spacing: avoid exact overlap
    const margin = 40;
    const grid = 20;
    let x = Math.round(((-panX / zoomLevel) + 100 + (addCtr % 8) * 60) / grid) * grid;
    let y = Math.round(((-panY / zoomLevel) + 100 + (addCtr % 5) * 60) / grid) * grid;

    // Check if occupied and shift
    while (nodes.find(n => Math.abs(n.x - x) < 20 && Math.abs(n.y - y) < 20)) {
        x += grid; y += grid;
    }

    nodes.push({ id, type, x, y, name: def.label, status: 'idle' });
    renderAll(); selectNode(id);
    saveToLocal();
    showNotif(`No "${def.label}" adicionado`, 'ok');
}

function clearCanvas() {
    if (!confirm('Limpar todos os nos?')) return;
    nodes = []; connections = []; selectedNode = null; selectedConn = null; collapsedNodes.clear();
    closePanel(); renderAll();
    saveToLocal();
    showNotif('Canvas limpo', 'warn');
}

function autoLayout() {
    nodes.forEach((n, i) => { n.x = 80 + i * 280; n.y = 200; });
    renderAll(); showNotif('Layout aplicado', 'ok');
}

function runFlow() {
    showNotif('Executando fluxo...', 'warn');
    let i = 0, vis = nodes.filter(n => !isHidden(n));
    const iv = setInterval(() => {
        if (i > 0) { const p = document.getElementById('node-' + (vis[i - 1] ? vis[i - 1].id : '')); if (p) p.classList.remove('executing'); }
        if (i >= vis.length) { clearInterval(iv); showNotif('Fluxo executado com sucesso', 'ok'); return; }
        const el = document.getElementById('node-' + vis[i].id); if (el) el.classList.add('executing');
        i++;
    }, 600);
}

function toggleLiveMode() {
    liveMode = !liveMode;
    document.getElementById('liveModeIcon').innerHTML = liveMode ? '&#9632;' : '&#9654;';
    document.getElementById('liveModeText').textContent = liveMode ? 'Stop' : 'Live';
    if (liveMode) {
        showNotif('Modo Live ativado', 'ok');
        liveInterval = setInterval(() => {
            if (!nodes.length) return;
            const sts = ['ok', 'warn', 'err', 'idle'];
            const n = nodes[Math.floor(Math.random() * nodes.length)];
            n.status = sts[Math.floor(Math.random() * sts.length)];
            renderAll();
        }, 2500);
    } else {
        clearInterval(liveInterval); nodes.forEach(n => n.status = 'idle');
        showNotif('Modo Live desativado', 'warn'); renderAll();
    }
}

function filterPalette(q) {
    q = q.toLowerCase();
    document.querySelectorAll('.palette-node').forEach(el => {
        const nm = el.querySelector('.palette-node-name');
        el.style.display = (nm && nm.textContent.toLowerCase().includes(q)) ? '' : 'none';
    });
}

function switchTab(el, tabId) {
    document.querySelectorAll('.panel-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel-tab-content').forEach(t => { t.classList.remove('active'); t.style.display = 'none'; });
    el.classList.add('active');
    const tab = document.getElementById('tab-' + tabId);
    if (tab) {
        tab.classList.add('active');
        tab.style.display = '';
    }
}

// Keybindings
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        if (isWiring) { cancelWiring(); return; }
        if (selectedConn != null) { selectedConn = null; renderConnections(); return; }
        closePanel(); return;
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        if (selectedConn != null) {
            connections = connections.filter(c => c.id !== selectedConn);
            selectedConn = null; renderAll(); showNotif('Conexao removida', 'warn'); return;
        }
        if (selectedNode != null) {
            nodes = nodes.filter(n => n.id !== selectedNode);
            connections = connections.filter(c => c.from !== selectedNode && c.to !== selectedNode);
            selectedNode = null; closePanel(); renderAll(); showNotif('No removido', 'warn');
        }
    }
    if (e.key === ' ') {
        if (document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
            e.preventDefault();
            if (isWiring) { cancelWiring(); return; }
            setTool(currentTool === 'pan' ? 'select' : 'pan');
        }
    }
});


