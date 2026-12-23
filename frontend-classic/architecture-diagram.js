(() => {
  'use strict';

  const NODE_TYPES = [
    { id: 'APPLICATION', label: 'Aplicación', color: '#00497B' },
    { id: 'SERVICE', label: 'Servicio', color: '#8EC44B' },
    { id: 'API', label: 'API', color: '#175cd3' },
    { id: 'DATABASE', label: 'Base de datos', color: '#946b00' },
    { id: 'GATEWAY', label: 'Gateway', color: '#68727d' },
    { id: 'INTEGRATION', label: 'Integración', color: '#5d8b25' },
    { id: 'INFRASTRUCTURE', label: 'Infraestructura', color: '#b42318' },
    { id: 'CLIENT', label: 'Cliente', color: '#161719' },
    { id: 'MESSAGE_BROKER', label: 'Broker', color: '#7c3aed' },
    { id: 'OTHER', label: 'Otro', color: '#87919a' }
  ];

  const EDGE_TYPES = [
    { id: 'SYNC', label: 'Síncrona' },
    { id: 'ASYNC', label: 'Asíncrona' },
    { id: 'DATA', label: 'Datos' },
    { id: 'EVENT', label: 'Eventos' }
  ];

  function uid(prefix = 'n') {
    return `${prefix}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  class DiagramEditor {
    constructor(container, initiative) {
      this.container = container;
      this.initiative = initiative;
      this.readonly = false;
      this.scale = 1;
      this.offsetX = 20;
      this.offsetY = 20;
      this.draggingNodeId = null;
      this.selectedNodeId = null;
      this.selectedEdgeId = null;
      this.connectingSourceId = null;
      this.isPanning = false;
      this.lastMouseX = 0;
      this.lastMouseY = 0;

      this.diagram = {
        name: 'Arquitectura',
        description: '',
        status: 'DRAFT',
        nodes: [],
        edges: []
      };

      this.renderSkeleton();
      this.attachEvents();
      this.load();
    }

    renderSkeleton() {
      this.container.innerHTML = `
        <div class="ad-toolbar">
          <button class="btn btn-sm" data-ad="save" title="Guardar diagrama">Guardar</button>
          <button class="btn btn-sm" data-ad="autoLayout" title="Organizar automáticamente">Organizar</button>
          <button class="btn btn-sm" data-ad="resetView" title="Resetear vista">Resetear vista</button>
          <button class="btn btn-sm" data-ad="impact" title="Evaluar impacto del nodo seleccionado">Evaluar impacto</button>
          <span class="ad-status" data-ad-status>Estado: Borrador</span>
        </div>
        <div class="ad-palette" data-ad-palette></div>
        <div class="ad-canvas" data-ad-canvas>
          <svg data-ad-svg width="100%" height="100%">
            <defs>
              <marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth">
                <path d="M0,0 L0,6 L9,3 z" fill="#87919a" />
              </marker>
              <marker id="arrow-selected" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto" markerUnits="strokeWidth">
                <path d="M0,0 L0,6 L9,3 z" fill="#00497B" />
              </marker>
            </defs>
            <g data-ad-world></g>
          </svg>
          <div class="ad-minimap" data-ad-minimap></div>
          <div class="ad-properties" data-ad-properties></div>
        </div>
      `;
      this.canvas = this.container.querySelector('[data-ad-canvas]');
      this.svg = this.container.querySelector('[data-ad-svg]');
      this.world = this.container.querySelector('[data-ad-world]');
      this.properties = this.container.querySelector('[data-ad-properties]');
      this.status = this.container.querySelector('[data-ad-status]');
      this.palette = this.container.querySelector('[data-ad-palette]');
      this.minimap = this.container.querySelector('[data-ad-minimap]');
      this.renderPalette();
    }

    renderPalette() {
      this.palette.innerHTML = `<h4>Componentes</h4>` + NODE_TYPES.map(t => `
        <div class="ad-palette-item" data-ad-add="${t.id}" style="--dot:${t.color}">
          <span class="ad-dot" style="background:${t.color}"></span>
          <span>${escapeHtml(t.label)}</span>
        </div>
      `).join('');
    }

    attachEvents() {
      this.container.addEventListener('click', e => {
        const btn = e.target.closest('[data-ad]');
        if (btn) {
          e.preventDefault();
          this.handleAction(btn.dataset.ad);
          return;
        }
        const add = e.target.closest('[data-ad-add]');
        if (add) {
          const type = NODE_TYPES.find(t => t.id === add.dataset.adAdd);
          this.addNode({ type: type.id, name: type.label });
          return;
        }
        if (e.target === this.canvas || e.target === this.svg) {
          this.deselect();
        }
      });

      this.svg.addEventListener('pointerdown', e => this.onPointerDown(e));
      this.svg.addEventListener('pointermove', e => this.onPointerMove(e));
      this.svg.addEventListener('pointerup', e => this.onPointerUp(e));
      this.svg.addEventListener('wheel', e => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        this.scale = Math.max(0.3, Math.min(3, this.scale * delta));
        this.updateTransform();
      }, { passive: false });

      this.properties.addEventListener('input', e => this.onPropertyInput(e));
      this.properties.addEventListener('click', e => {
        const btn = e.target.closest('[data-ad-prop]');
        if (btn) this.handlePropertyAction(btn.dataset.adProp);
      });
    }

    handleAction(action) {
      if (action === 'save') return this.save();
      if (action === 'autoLayout') return this.autoLayout();
      if (action === 'resetView') { this.scale = 1; this.offsetX = 20; this.offsetY = 20; this.updateTransform(); }
      if (action === 'impact') return this.evaluateImpact();
    }

    onPointerDown(e) {
      const nodeEl = e.target.closest('[data-node-id]');
      const edgeEl = e.target.closest('[data-edge-id]');
      if (nodeEl) {
        const id = nodeEl.dataset.nodeId;
        if (this.connectingSourceId) {
          if (this.connectingSourceId !== id) this.addEdge({ source: this.connectingSourceId, target: id });
          this.connectingSourceId = null;
          this.render();
          return;
        }
        this.selectNode(id);
        this.draggingNodeId = id;
      } else if (edgeEl) {
        this.selectEdge(edgeEl.dataset.edgeId);
      } else {
        if (this.connectingSourceId) {
          this.connectingSourceId = null;
          this.render();
        }
        this.isPanning = true;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      }
      this.svg.setPointerCapture(e.pointerId);
    }

    onPointerMove(e) {
      if (this.isPanning) {
        this.offsetX += e.clientX - this.lastMouseX;
        this.offsetY += e.clientY - this.lastMouseY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.updateTransform();
      } else if (this.draggingNodeId) {
        const node = this.diagram.nodes.find(n => n.nodeId === this.draggingNodeId);
        if (node) {
          node.positionX += (e.clientX - this.lastMouseX) / this.scale;
          node.positionY += (e.clientY - this.lastMouseY) / this.scale;
          this.lastMouseX = e.clientX;
          this.lastMouseY = e.clientY;
          this.render();
        }
      }
    }

    onPointerUp(e) {
      this.draggingNodeId = null;
      this.isPanning = false;
      try { this.svg.releasePointerCapture(e.pointerId); } catch {}
    }

    updateTransform() {
      this.world.setAttribute('transform', `translate(${this.offsetX}, ${this.offsetY}) scale(${this.scale})`);
      this.renderMinimap();
    }

    addNode(props) {
      if (this.readonly) return;
      const typeDef = NODE_TYPES.find(t => t.id === props.type) || NODE_TYPES[0];
      const count = this.diagram.nodes.filter(n => n.type === typeDef.id).length + 1;
      const node = {
        nodeId: uid(),
        name: props.name || `${typeDef.label} ${count}`,
        description: props.description || '',
        type: typeDef.id,
        responsibilities: props.responsibilities || '',
        positionX: props.x ?? 50 + this.diagram.nodes.length * 30,
        positionY: props.y ?? 80 + this.diagram.nodes.length * 20,
        status: 'DRAFT',
        justification: props.justification || '',
        sourceField: props.sourceField || '',
        approved: false
      };
      this.diagram.nodes.push(node);
      this.selectNode(node.nodeId);
      this.render();
    }

    addEdge(props) {
      if (this.readonly) return;
      const exists = this.diagram.edges.find(e =>
        (e.sourceNodeId === props.source && e.targetNodeId === props.target) ||
        (e.sourceNodeId === props.target && e.targetNodeId === props.source));
      if (exists) return;
      this.diagram.edges.push({
        edgeId: uid('e'),
        sourceNodeId: props.source,
        targetNodeId: props.target,
        type: props.type || 'SYNC',
        label: props.label || '',
        compatibilityWarnings: '',
        status: 'DRAFT'
      });
      this.render();
    }

    deleteNode(id) {
      if (this.readonly) return;
      this.diagram.nodes = this.diagram.nodes.filter(n => n.nodeId !== id);
      this.diagram.edges = this.diagram.edges.filter(e => e.sourceNodeId !== id && e.targetNodeId !== id);
      if (this.selectedNodeId === id) this.selectedNodeId = null;
      this.render();
    }

    deleteEdge(id) {
      if (this.readonly) return;
      this.diagram.edges = this.diagram.edges.filter(e => e.edgeId !== id);
      if (this.selectedEdgeId === id) this.selectedEdgeId = null;
      this.render();
    }

    selectNode(id) {
      this.selectedNodeId = id;
      this.selectedEdgeId = null;
      this.renderProperties();
    }

    selectEdge(id) {
      this.selectedEdgeId = id;
      this.selectedNodeId = null;
      this.renderProperties();
    }

    deselect() {
      this.selectedNodeId = null;
      this.selectedEdgeId = null;
      this.connectingSourceId = null;
      this.renderProperties();
    }

    render() {
      const ns = 'http://www.w3.org/2000/svg';
      this.world.innerHTML = '';

      this.diagram.edges.forEach(edge => {
        const s = this.diagram.nodes.find(n => n.nodeId === edge.sourceNodeId);
        const t = this.diagram.nodes.find(n => n.nodeId === edge.targetNodeId);
        if (!s || !t) return;
        const sx = s.positionX + 60, sy = s.positionY + 25;
        const tx = t.positionX + 60, ty = t.positionY + 25;
        const selected = edge.edgeId === this.selectedEdgeId;
        const line = document.createElementNS(ns, 'line');
        line.setAttribute('x1', sx);
        line.setAttribute('y1', sy);
        line.setAttribute('x2', tx);
        line.setAttribute('y2', ty);
        line.setAttribute('stroke', selected ? '#00497B' : '#87919a');
        line.setAttribute('stroke-width', selected ? 2.5 : 1.5);
        line.setAttribute('marker-end', selected ? 'url(#arrow-selected)' : 'url(#arrow)');
        line.setAttribute('data-edge-id', edge.edgeId);
        line.style.cursor = 'pointer';
        this.world.appendChild(line);

        if (edge.label) {
          const midX = (sx + tx) / 2, midY = (sy + ty) / 2;
          const text = document.createElementNS(ns, 'text');
          text.setAttribute('x', midX);
          text.setAttribute('y', midY - 5);
          text.setAttribute('text-anchor', 'middle');
          text.setAttribute('font-size', '10');
          text.setAttribute('fill', '#4a5563');
          text.setAttribute('class', 'ad-edge-label');
          text.textContent = edge.label;
          this.world.appendChild(text);
        }
      });

      this.diagram.nodes.forEach(node => {
        const typeDef = NODE_TYPES.find(t => t.id === node.type) || NODE_TYPES[0];
        const g = document.createElementNS(ns, 'g');
        g.setAttribute('transform', `translate(${node.positionX}, ${node.positionY})`);
        g.setAttribute('data-node-id', node.nodeId);
        g.style.cursor = 'move';

        const selected = node.nodeId === this.selectedNodeId;
        const rect = document.createElementNS(ns, 'rect');
        rect.setAttribute('width', 120);
        rect.setAttribute('height', 50);
        rect.setAttribute('rx', 6);
        rect.setAttribute('fill', typeDef.color);
        rect.setAttribute('stroke', selected ? '#00497B' : '#fff');
        rect.setAttribute('stroke-width', selected ? 3 : 1);
        g.appendChild(rect);

        const text = document.createElementNS(ns, 'text');
        text.setAttribute('x', 60);
        text.setAttribute('y', 22);
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('fill', '#fff');
        text.setAttribute('font-size', '11');
        text.setAttribute('font-weight', '600');
        text.textContent = node.name.length > 18 ? node.name.slice(0, 17) + '…' : node.name;
        g.appendChild(text);

        const sub = document.createElementNS(ns, 'text');
        sub.setAttribute('x', 60);
        sub.setAttribute('y', 38);
        sub.setAttribute('text-anchor', 'middle');
        sub.setAttribute('fill', 'rgba(255,255,255,0.85)');
        sub.setAttribute('font-size', '9');
        sub.textContent = typeDef.label;
        g.appendChild(sub);

        this.world.appendChild(g);
      });

      this.renderProperties();
      this.renderMinimap();
      this.status.textContent = `Estado: ${this.diagram.status === 'CONFIRMED' ? 'Confirmado' : 'Borrador'} · ${this.diagram.nodes.length} componentes · ${this.diagram.edges.length} conexiones`;
    }

    renderProperties() {
      if (this.selectedNodeId) {
        const node = this.diagram.nodes.find(n => n.nodeId === this.selectedNodeId);
        if (!node) return;
        const typeOptions = NODE_TYPES.map(t => `<option value="${t.id}" ${node.type === t.id ? 'selected' : ''}>${escapeHtml(t.label)}</option>`).join('');
        this.properties.innerHTML = `
          <h4>Componente</h4>
          <label>Nombre</label>
          <input class="input" data-ad-field="name" value="${escapeHtml(node.name)}">
          <label>Tipo</label>
          <select class="input" data-ad-field="type">${typeOptions}</select>
          <label>Descripción</label>
          <textarea class="textarea" rows="2" data-ad-field="description">${escapeHtml(node.description)}</textarea>
          <label>Responsabilidades</label>
          <textarea class="textarea" rows="2" data-ad-field="responsibilities">${escapeHtml(node.responsibilities)}</textarea>
          <label>Justificación</label>
          <textarea class="textarea" rows="2" data-ad-field="justification" placeholder="¿Por qué existe este componente?">${escapeHtml(node.justification)}</textarea>
          <label>Origen</label>
          <input class="input" data-ad-field="sourceField" value="${escapeHtml(node.sourceField)}" placeholder="Ej: wizard de arquitectura, Genesis, importación">
          <div class="ad-prop-actions">
            <button class="btn btn-sm" data-ad-prop="connect" ${this.readonly ? 'disabled' : ''}>Conectar con otro</button>
            <button class="btn btn-sm btn-danger" data-ad-prop="delete" ${this.readonly ? 'disabled' : ''}>Eliminar</button>
          </div>
        `;
      } else if (this.selectedEdgeId) {
        const edge = this.diagram.edges.find(e => e.edgeId === this.selectedEdgeId);
        if (!edge) return;
        const typeOptions = EDGE_TYPES.map(t => `<option value="${t.id}" ${edge.type === t.id ? 'selected' : ''}>${escapeHtml(t.label)}</option>`).join('');
        this.properties.innerHTML = `
          <h4>Conexión</h4>
          <label>Tipo</label>
          <select class="input" data-ad-field="type">${typeOptions}</select>
          <label>Etiqueta</label>
          <input class="input" data-ad-field="label" value="${escapeHtml(edge.label)}">
          <label>Advertencias</label>
          <input class="input" data-ad-field="warnings" value="${escapeHtml(edge.compatibilityWarnings)}" placeholder="Incompatibilidades detectadas">
          <div class="ad-prop-actions">
            <button class="btn btn-sm btn-danger" data-ad-prop="delete" ${this.readonly ? 'disabled' : ''}>Eliminar</button>
          </div>
        `;
      } else {
        this.properties.innerHTML = `
          <h4>Diagrama</h4>
          <p class="muted">Seleccioná un componente o una conexión para ver sus propiedades.</p>
          <label>Nombre del diagrama</label>
          <input class="input" data-ad-field="diagramName" value="${escapeHtml(this.diagram.name)}">
          <label>Descripción</label>
          <textarea class="textarea" rows="2" data-ad-field="diagramDesc">${escapeHtml(this.diagram.description)}</textarea>
        `;
      }
    }

    onPropertyInput(e) {
      const field = e.target.dataset.adField;
      if (!field) return;
      const value = e.target.value;
      if (field === 'diagramName') this.diagram.name = value;
      else if (field === 'diagramDesc') this.diagram.description = value;
      else if (this.selectedNodeId) {
        const node = this.diagram.nodes.find(n => n.nodeId === this.selectedNodeId);
        if (node) {
          if (field === 'type') node.type = value;
          else node[field] = value;
          if (field === 'name' || field === 'type') this.render();
        }
      } else if (this.selectedEdgeId) {
        const edge = this.diagram.edges.find(e => e.edgeId === this.selectedEdgeId);
        if (edge) {
          if (field === 'warnings') edge.compatibilityWarnings = value;
          else edge[field] = value;
          if (field === 'type' || field === 'label') this.render();
        }
      }
    }

    handlePropertyAction(action) {
      if (action === 'delete') {
        if (this.selectedNodeId) this.deleteNode(this.selectedNodeId);
        else if (this.selectedEdgeId) this.deleteEdge(this.selectedEdgeId);
      } else if (action === 'connect') {
        if (this.selectedNodeId) {
          this.connectingSourceId = this.selectedNodeId;
          this.toast('Hacé clic en el componente destino.', '');
        }
      }
    }

    renderMinimap() {
      if (!this.diagram.nodes.length) {
        this.minimap.innerHTML = '';
        return;
      }
      const xs = this.diagram.nodes.map(n => n.positionX);
      const ys = this.diagram.nodes.map(n => n.positionY);
      const minX = Math.min(...xs), maxX = Math.max(...xs) + 120;
      const minY = Math.min(...ys), maxY = Math.max(...ys) + 50;
      const width = Math.max(150, maxX - minX);
      const height = Math.max(100, maxY - minY);
      const scale = Math.min(150 / width, 100 / height);
      const dots = this.diagram.nodes.map(n => {
        const x = (n.positionX - minX) * scale;
        const y = (n.positionY - minY) * scale;
        return `<rect x="${x}" y="${y}" width="${120 * scale}" height="${50 * scale}" fill="#00497B" rx="2"/>`;
      }).join('');
      this.minimap.innerHTML = `<svg width="150" height="100" viewBox="0 0 150 100">${dots}</svg>`;
    }

    autoLayout() {
      if (this.readonly) return;
      const cols = Math.ceil(Math.sqrt(this.diagram.nodes.length));
      this.diagram.nodes.forEach((node, i) => {
        node.positionX = 60 + (i % cols) * 180;
        node.positionY = 60 + Math.floor(i / cols) * 110;
      });
      this.render();
    }

    async load() {
      if (typeof API !== 'undefined' && API.isLoggedIn && API.isLoggedIn() && API.getArchitectureDiagram) {
        try {
          const data = await API.getArchitectureDiagram();
          if (data) this.applyDiagram(data);
        } catch (err) {
          console.warn('No se pudo cargar el diagrama:', err.message);
        }
      } else {
        const local = localStorage.getItem(`af-diagram-${this.initiative.id}`);
        if (local) {
          try { this.applyDiagram(JSON.parse(local)); } catch {}
        }
      }
      this.render();
    }

    applyDiagram(data) {
      this.diagram.name = data.name || 'Arquitectura';
      this.diagram.description = data.description || '';
      this.diagram.status = data.status || 'DRAFT';
      this.diagram.nodes = (data.nodes || []).map(n => ({
        nodeId: n.nodeId || uid(),
        name: n.name || '',
        description: n.description || '',
        type: n.type || 'SERVICE',
        responsibilities: n.responsibilities || '',
        positionX: n.positionX ?? 50,
        positionY: n.positionY ?? 50,
        status: n.status || 'DRAFT',
        justification: n.justification || '',
        sourceField: n.sourceField || '',
        approved: n.approved || false
      }));
      this.diagram.edges = (data.edges || []).map(e => ({
        edgeId: e.edgeId || uid('e'),
        sourceNodeId: e.sourceNodeId,
        targetNodeId: e.targetNodeId,
        type: e.type || 'SYNC',
        label: e.label || '',
        compatibilityWarnings: e.compatibilityWarnings || '',
        status: e.status || 'DRAFT'
      }));
    }

    toPayload() {
      return {
        name: this.diagram.name,
        description: this.diagram.description,
        nodes: this.diagram.nodes,
        edges: this.diagram.edges
      };
    }

    async save() {
      if (this.readonly) return;
      try {
        if (typeof API !== 'undefined' && API.isLoggedIn && API.isLoggedIn() && API.saveArchitectureDiagram) {
          await API.saveArchitectureDiagram(this.toPayload());
          this.toast('Diagrama guardado en el servidor.', 'success');
        } else {
          localStorage.setItem(`af-diagram-${this.initiative.id}`, JSON.stringify(this.toPayload()));
          this.toast('Diagrama guardado localmente.', 'success');
        }
      } catch (err) {
        this.toast('Error al guardar: ' + err.message, 'error');
      }
    }

    async evaluateImpact() {
      if (!this.selectedNodeId) {
        this.toast('Seleccioná un componente para evaluar su impacto.', 'error');
        return;
      }
      const node = this.diagram.nodes.find(n => n.nodeId === this.selectedNodeId);
      if (!node) return;

      const impacted = [];
      this.diagram.edges.forEach(edge => {
        if (edge.sourceNodeId === node.nodeId) {
          const target = this.diagram.nodes.find(n => n.nodeId === edge.targetNodeId);
          if (target) impacted.push({ name: target.name, relation: 'depende de este componente' });
        } else if (edge.targetNodeId === node.nodeId) {
          const source = this.diagram.nodes.find(n => n.nodeId === edge.sourceNodeId);
          if (source) impacted.push({ name: source.name, relation: 'este componente depende de él' });
        }
      });

      let remoteImpact = null;
      if (typeof API !== 'undefined' && API.isLoggedIn && API.isLoggedIn() && API.analyzeImpact) {
        try { remoteImpact = await API.analyzeImpact(node.nodeId); } catch {}
      }

      const list = (remoteImpact?.impactedElements || impacted).map(i => `<li><strong>${escapeHtml(i.name || i)}</strong>${i.relation ? ` — ${escapeHtml(i.relation)}` : ''}</li>`).join('');
      const requires = node.approved ? '<div class="impact-warning">Este componente ya fue aprobado. Cualquier cambio requiere confirmación.</div>' : '';

      this.modalHtml = `<div class="modal-overlay"><div class="modal"><div class="modal-head"><h3>Impacto de cambiar «${escapeHtml(node.name)}»</h3><button class="btn btn-icon" data-ad-modal-close>✕</button></div><div class="modal-body">
        ${requires}
        <p>Componentes relacionados detectados:</p>
        <ul>${list || '<li>No hay conexiones registradas.</li>'}</ul>
        ${remoteImpact?.recommendation ? `<p><strong>Recomendación:</strong> ${escapeHtml(remoteImpact.recommendation)}</p>` : ''}
      </div></div></div>`;
      document.body.insertAdjacentHTML('beforeend', this.modalHtml);
      document.querySelector('[data-ad-modal-close]').addEventListener('click', () => {
        document.querySelector('.modal-overlay')?.remove();
      });
    }

    toast(message, type = '') {
      if (typeof toast === 'function') toast(message, type);
    }
  }

  let activeEditor = null;

  window.ArchitectureDiagramEditor = {
    mount(container, initiative) {
      activeEditor = new DiagramEditor(container, initiative);
      return activeEditor;
    },
    getDiagram() { return activeEditor ? activeEditor.toPayload() : null; },
    addNode(props) { return activeEditor ? activeEditor.addNode(props) : null; },
    addEdge(props) { return activeEditor ? activeEditor.addEdge(props) : null; },
    save() { return activeEditor ? activeEditor.save() : Promise.resolve(); },
    NODE_TYPES,
    EDGE_TYPES
  };
})();