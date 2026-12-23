(() => {
  'use strict';

  const QUESTIONS = [
    {
      key: 'deployment',
      title: '¿Dónde necesitás que funcione la aplicación?',
      help: 'Elegí la opción que mejor describa dónde se va a ejecutar la solución.',
      options: [
        { value: 'cloud', label: 'En la nube', detail: 'Infraestructura gestionada por un proveedor cloud.' },
        { value: 'on-premise', label: 'En infraestructura propia', detail: 'Servidores o datacenter del cliente.' },
        { value: 'hybrid', label: 'En un entorno híbrido', detail: 'Parte en la nube y parte en infraestructura propia.' }
      ],
      allowRecommend: true
    },
    {
      key: 'cloudProvider',
      title: '¿Tenés restricciones de proveedor cloud?',
      help: 'Si ya elegiste nube u híbrido, indicá si hay un proveedor definido.',
      dependsOn: { key: 'deployment', values: ['cloud', 'hybrid'] },
      options: [
        { value: 'none', label: 'Sin preferencia', detail: 'Se evaluará la mejor opción según el contexto.' },
        { value: 'aws', label: 'AWS', detail: 'Amazon Web Services.' },
        { value: 'azure', label: 'Azure', detail: 'Microsoft Azure.' },
        { value: 'gcp', label: 'Google Cloud', detail: 'Google Cloud Platform.' },
        { value: 'multi', label: 'Multicloud', detail: 'Más de un proveedor cloud.' }
      ],
      allowRecommend: true
    },
    {
      key: 'users',
      title: '¿Cómo van a interactuar los usuarios con la aplicación?',
      help: 'Elegí el canal principal de uso.',
      options: [
        { value: 'web', label: 'Por una página web', detail: 'Navegador de escritorio o laptop.' },
        { value: 'mobile', label: 'Por celular', detail: 'Aplicación móvil o web responsive.' },
        { value: 'chat', label: 'Por chat o asistente', detail: 'Interacción conversacional.' },
        { value: 'api', label: 'Solo por API', detail: 'Otros sistemas se conectarán a esta solución.' },
        { value: 'mixed', label: 'Varios canales', detail: 'Combinación de los anteriores.' }
      ],
      allowRecommend: true
    },
    {
      key: 'integrations',
      title: '¿Necesitás conectarla con otros sistemas?',
      help: 'Indicá si la solución debe integrarse con aplicaciones o servicios existentes.',
      options: [
        { value: 'none', label: 'No, es independiente', detail: 'No requiere conexiones externas.' },
        { value: 'few', label: 'Sí, con pocos sistemas', detail: 'Una o dos integraciones puntuales.' },
        { value: 'many', label: 'Sí, con muchos sistemas', detail: 'Varias integraciones o ecosistema complejo.' },
        { value: 'unknown', label: 'No estoy seguro', detail: 'La IA revisará Discovery para proponer integraciones.' }
      ],
      allowRecommend: true
    },
    {
      key: 'data',
      title: '¿Qué tipo de información va a manejar?',
      help: 'Elegí la opción que mejor represente los datos principales.',
      options: [
        { value: 'relational', label: 'Datos estructurados', detail: 'Registros con campos definidos, como bases relacionales.' },
        { value: 'documents', label: 'Documentos y archivos', detail: 'PDFs, imágenes, Office, etc.' },
        { value: 'events', label: 'Eventos o mensajes', detail: 'Flujo de eventos en tiempo real.' },
        { value: 'mixed', label: 'Varios tipos', detail: 'Combinación de estructurados, documentos y eventos.' }
      ],
      allowRecommend: true
    },
    {
      key: 'security',
      title: '¿Hay requisitos de seguridad o acceso especiales?',
      help: 'Indicá si hay necesidades particulares de autenticación, permisos o protección de datos.',
      options: [
        { value: 'standard', label: 'Estándar', detail: 'Usuarios con login y roles básicos.' },
        { value: 'sso', label: 'Autenticación corporativa (SSO)', detail: 'Integración con login existente de la empresa.' },
        { value: 'high', label: 'Alta seguridad', detail: 'Datos sensibles, cifrado, auditoría requerida.' },
        { value: 'unknown', label: 'No estoy seguro', detail: 'Se revisarán las restricciones de Discovery.' }
      ],
      allowRecommend: true
    }
  ];

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function getAnswers(initiative) {
    if (!initiative) return {};
    if (!initiative._guidedAnswers) initiative._guidedAnswers = {};
    return initiative._guidedAnswers;
  }

  function setAnswer(initiative, key, value, freeText) {
    const answers = getAnswers(initiative);
    answers[key] = { value, freeText: freeText || '', answeredAt: new Date().toISOString() };
  }

  function getAnswer(initiative, key) {
    return getAnswers(initiative)[key] || {};
  }

  function getVisibleQuestions(initiative) {
    const answers = getAnswers(initiative);
    return QUESTIONS.filter(q => {
      if (!q.dependsOn) return true;
      const dep = answers[q.dependsOn.key]?.value;
      return dep && q.dependsOn.values.includes(dep);
    });
  }

  function renderProgress(step, total) {
    const pct = total === 0 ? 0 : Math.round(((step + 1) / total) * 100);
    return `<div class="aw-progress"><div class="aw-progress-bar" style="width:${pct}%"></div></div><div class="aw-step-count">Pregunta ${step + 1} de ${total}</div>`;
  }

  function renderRecommendation(rec) {
    if (!rec) return '';
    return `<div class="aw-recommendation">
      <div class="aw-recommendation-title">Recomendación de IA</div>
      <div class="aw-recommendation-row"><strong>Alternativa:</strong> ${escapeHtml(rec.recommendedOption)}</div>
      <div class="aw-recommendation-row"><strong>Motivo:</strong> ${escapeHtml(rec.reason)}</div>
      ${Array.isArray(rec.advantages) && rec.advantages.length ? `<div class="aw-recommendation-row"><strong>Ventajas:</strong> ${rec.advantages.map(escapeHtml).join(' · ')}</div>` : ''}
      ${Array.isArray(rec.restrictions) && rec.restrictions.length ? `<div class="aw-recommendation-row"><strong>Restricciones:</strong> ${rec.restrictions.map(escapeHtml).join(' · ')}</div>` : ''}
      ${rec.missingInfo ? `<div class="aw-recommendation-row"><strong>Información faltante:</strong> ${escapeHtml(rec.missingInfo)}</div>` : ''}
      <div class="aw-recommendation-actions">
        <button class="btn btn-primary" data-action="arch-wizard-accept" data-value="${escapeHtml(rec.recommendedOption)}">Aceptar</button>
        <button class="btn" data-action="arch-wizard-reject">Rechazar</button>
      </div>
    </div>`;
  }

  function render(initiative, step, recommendation, aiLoading) {
    const questions = getVisibleQuestions(initiative);
    if (step >= questions.length) {
      const answers = getAnswers(initiative);
      const rows = questions.map(q => {
        const a = answers[q.key];
        const opt = q.options.find(o => o.value === a?.value);
        return `<div class="aw-summary-row"><span>${escapeHtml(q.title)}</span><strong>${opt ? escapeHtml(opt.label) : escapeHtml(a?.value || '-')}</strong></div>`;
      }).join('');
      return `<div class="aw-done">
        <h3>¡Listo! Revisá tus respuestas</h3>
        <p class="aw-help">Si querés cambiar algo, podés volver atrás. Cuando estés conforme, confirmá para que se reflejen en la arquitectura.</p>
        <div class="aw-summary">${rows}</div>
        <div class="aw-actions">
          <button class="btn" data-action="arch-wizard-prev">Volver atrás</button>
          <button class="btn btn-primary" data-action="arch-wizard-confirm">Confirmar respuestas</button>
        </div>
      </div>`;
    }

    const q = questions[step];
    const answer = getAnswer(initiative, q.key);
    const optionsHtml = q.options.map(opt => {
      const selected = answer.value === opt.value ? 'selected' : '';
      return `<label class="aw-option ${selected}">
        <input type="radio" name="aw-opt" value="${escapeHtml(opt.value)}" ${selected ? 'checked' : ''} data-action="arch-wizard-select" data-question="${escapeHtml(q.key)}">
        <span class="aw-option-label">${escapeHtml(opt.label)}</span>
        <span class="aw-option-detail">${escapeHtml(opt.detail)}</span>
      </label>`;
    }).join('');

    const recommendBtn = q.allowRecommend ? `<button class="btn" data-action="arch-wizard-recommend" data-question="${escapeHtml(q.key)}" ${aiLoading ? 'disabled' : ''}>No sé, recomendame</button>` : '';

    return `<div class="aw-wizard">
      ${renderProgress(step, questions.length)}
      <div class="aw-question">
        <h3>${escapeHtml(q.title)}</h3>
        <p class="aw-help">${escapeHtml(q.help)}</p>
        <div class="aw-options">${optionsHtml}</div>
        <div class="aw-free-text">
          <label>Comentario adicional (opcional)</label>
          <textarea class="input" rows="2" data-action="arch-wizard-free" data-question="${escapeHtml(q.key)}" placeholder="¿Hay algo más que deba considerarse?">${escapeHtml(answer.freeText || '')}</textarea>
        </div>
        ${renderRecommendation(recommendation)}
        <div class="aw-actions">
          <button class="btn" data-action="arch-wizard-prev" ${step === 0 ? 'disabled' : ''}>Atrás</button>
          <div class="aw-actions-right">
            ${recommendBtn}
            <button class="btn btn-primary" data-action="arch-wizard-next">Siguiente</button>
          </div>
        </div>
      </div>
    </div>`;
  }

  function applyToArchitecture(initiative) {
    const answers = getAnswers(initiative);
    const a = initiative.architecture || {};
    const deployment = answers.deployment?.value;
    const provider = answers.cloudProvider?.value;
    const users = answers.users?.value;
    const integrations = answers.integrations?.value;
    const data = answers.data?.value;
    const security = answers.security?.value;

    a.experience = a.experience || '';
    a.dataStore = a.dataStore || '';

    const capabilities = [];
    if (users === 'web') capabilities.push('Interfaz web');
    if (users === 'mobile') capabilities.push('Experiencia móvil');
    if (users === 'chat') capabilities.push('Asistente conversacional');
    if (users === 'api') capabilities.push('API para integración');
    if (integrations !== 'none') capabilities.push('Integraciones con sistemas externos');
    if (data === 'documents') capabilities.push('Gestión documental');
    if (data === 'events') capabilities.push('Procesamiento de eventos');

    const tools = [];
    if (deployment === 'cloud' || deployment === 'hybrid') tools.push('Infraestructura cloud');
    if (deployment === 'on-premise' || deployment === 'hybrid') tools.push('Infraestructura propia');
    if (security === 'sso') tools.push('Autenticación corporativa (SSO)');
    if (security === 'high') tools.push('Cifrado y auditoría');

    a.capabilities = capabilities;
    a.tools = tools;

    if (!a.security) {
      a.security = security === 'high' ? 'Alta seguridad: SSO, cifrado, auditoría y control de acceso.' :
                   security === 'sso' ? 'Autenticación corporativa mediante SSO y control de roles.' :
                   'Seguridad estándar: autenticación de usuarios y control de acceso básico.';
    }

    if (!a.nfr) {
      a.nfr = 'Disponibilidad, escalabilidad y tiempos de respuesta acordes al canal de uso (' +
              (users === 'web' ? 'web' : users === 'mobile' ? 'móvil' : users === 'chat' ? 'chat' : users === 'api' ? 'API' : 'varios canales') +
              ') y volumen esperado.';
    }

    initiative.architecture = a;
  }

  window.ArchitectureWizard = { render, getAnswers, getAnswer, setAnswer, applyToArchitecture, getVisibleQuestions, QUESTIONS };
})();