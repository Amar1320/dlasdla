(() => {
  const widget = document.getElementById('websiteAssistant');
  if (!widget) {
    return;
  }

  const toggleButton = widget.querySelector('[data-assistant-toggle]');
  const panel = widget.querySelector('[data-assistant-panel]');
  const closeButton = widget.querySelector('[data-assistant-close]');
  const messages = widget.querySelector('[data-assistant-messages]');
  const form = widget.querySelector('[data-assistant-form]');
  const input = widget.querySelector('[data-assistant-input]');
  const sendButton = widget.querySelector('[data-assistant-send]');

  const endpoint = widget.dataset.assistantEndpoint || '/api/assistant';
  const openLabel = widget.dataset.assistantOpenLabel || 'Smart assistant';
  const greeting = widget.dataset.assistantGreeting || 'Hi, I can help.';
  const errorLabel = widget.dataset.assistantError || 'Something went wrong.';
  const sendLabel = widget.dataset.assistantSendLabel || 'Send';
  const loadingLabel = widget.dataset.assistantLang === 'ar' ? '...' : '...';

  const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';
  let welcomeShown = false;
  let isSubmitting = false;
  const isArabic = widget.dataset.assistantLang === 'ar';

  if (input && widget.dataset.assistantPlaceholder) {
    input.placeholder = widget.dataset.assistantPlaceholder;
  }

  if (toggleButton && openLabel) {
    toggleButton.setAttribute('aria-label', openLabel);
  }

  function scrollToBottom() {
    if (messages) {
      messages.scrollTop = messages.scrollHeight;
    }
  }

  function createBubble(text, role, extraClass = '') {
    const bubble = document.createElement('div');
    bubble.className = `website-assistant__message website-assistant__message--${role}${extraClass ? ` ${extraClass}` : ''}`;
    bubble.textContent = text;
    return bubble;
  }

  function appendBubble(text, role = 'assistant', extraClass = '') {
    if (!messages) {
      return null;
    }

    const bubble = createBubble(text, role, extraClass);
    messages.appendChild(bubble);
    scrollToBottom();
    return bubble;
  }

  function appendTyping() {
    if (!messages) {
      return null;
    }

    const bubble = document.createElement('div');
    bubble.className = 'website-assistant__message website-assistant__message--assistant';

    const typing = document.createElement('span');
    typing.className = 'website-assistant__typing';
    typing.setAttribute('aria-label', loadingLabel);

    for (let index = 0; index < 3; index += 1) {
      const dot = document.createElement('span');
      typing.appendChild(dot);
    }

    bubble.appendChild(typing);
    messages.appendChild(bubble);
    scrollToBottom();
    return bubble;
  }

  function createSuggestionSectionTitle(label) {
    const title = document.createElement('div');
    title.textContent = label;
    title.style.fontSize = '0.8rem';
    title.style.fontWeight = '700';
    title.style.color = '#cbd5e1';
    title.style.marginBottom = '0.35rem';
    return title;
  }

  function createChipContainer() {
    const container = document.createElement('div');
    container.style.display = 'flex';
    container.style.flexWrap = 'wrap';
    container.style.gap = '0.5rem';
    return container;
  }

  function createSuggestionBubble() {
    const bubble = document.createElement('div');
    bubble.className = 'website-assistant__message website-assistant__message--assistant';
    bubble.style.display = 'grid';
    bubble.style.gap = '0.75rem';
    return bubble;
  }

  function createActionButton(label, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-secondary btn-sm';
    button.textContent = label;
    button.style.whiteSpace = 'normal';
    button.style.lineHeight = '1.35';
    button.style.textAlign = 'start';
    button.addEventListener('click', onClick);
    return button;
  }

  function renderSuggestions(suggestions) {
    if (!messages || !suggestions) {
      return;
    }

    const followUpQuestions = Array.isArray(suggestions.followUpQuestions) ? suggestions.followUpQuestions.filter(Boolean).slice(0, 4) : [];
    const recommendedActions = Array.isArray(suggestions.recommendedActions) ? suggestions.recommendedActions.filter(Boolean).slice(0, 3) : [];
    const relatedTopics = Array.isArray(suggestions.relatedTopics) ? suggestions.relatedTopics.filter(Boolean).slice(0, 4) : [];

    if (!followUpQuestions.length && !recommendedActions.length && !relatedTopics.length) {
      return;
    }

    const bubble = createSuggestionBubble();

    if (followUpQuestions.length) {
      bubble.appendChild(createSuggestionSectionTitle(isArabic ? 'أسئلة مقترحة' : 'Suggested questions'));
      const chipContainer = createChipContainer();
      followUpQuestions.forEach((question) => {
        chipContainer.appendChild(createActionButton(question, () => sendQuestion(question)));
      });
      bubble.appendChild(chipContainer);
    }

    if (recommendedActions.length) {
      bubble.appendChild(createSuggestionSectionTitle(isArabic ? 'إجراءات موصى بها' : 'Recommended actions'));
      recommendedActions.forEach((actionGroup) => {
        const actionCard = document.createElement('div');
        actionCard.style.display = 'grid';
        actionCard.style.gap = '0.55rem';
        actionCard.style.padding = '0.8rem';
        actionCard.style.borderRadius = '0.9rem';
        actionCard.style.border = '1px solid rgba(148, 163, 184, 0.12)';
        actionCard.style.background = 'rgba(255, 255, 255, 0.03)';

        if (actionGroup.message) {
          const message = document.createElement('div');
          message.textContent = actionGroup.message;
          message.style.color = '#e2e8f0';
          message.style.fontSize = '0.88rem';
          actionCard.appendChild(message);
        }

        if (Array.isArray(actionGroup.actions) && actionGroup.actions.length) {
          const actionChips = createChipContainer();
          actionGroup.actions.slice(0, 4).forEach((action) => {
            if (!action || !action.text) {
              return;
            }

            if (action.link) {
              const link = document.createElement('a');
              link.className = 'btn btn-secondary btn-sm';
              link.textContent = action.text;
              link.style.whiteSpace = 'normal';
              link.style.lineHeight = '1.35';
              link.style.textAlign = 'start';
              link.href = action.link.startsWith('/') ? action.link : `/${action.link}`;
              actionChips.appendChild(link);
              return;
            }

            actionChips.appendChild(createActionButton(action.text, () => sendQuestion(action.command || action.text)));
          });
          actionCard.appendChild(actionChips);
        }

        bubble.appendChild(actionCard);
      });
    }

    if (relatedTopics.length) {
      bubble.appendChild(createSuggestionSectionTitle(isArabic ? 'مواضيع ذات صلة' : 'Related topics'));
      const chipContainer = createChipContainer();
      relatedTopics.forEach((topic) => {
        chipContainer.appendChild(createActionButton(topic, () => sendQuestion(topic)));
      });
      bubble.appendChild(chipContainer);
    }

    messages.appendChild(bubble);
    scrollToBottom();
  }

  function setBusy(busy) {
    isSubmitting = busy;

    if (input) {
      input.disabled = busy;
    }

    if (sendButton) {
      sendButton.disabled = busy;
      sendButton.textContent = busy ? loadingLabel : sendLabel;
    }
  }

  function ensureGreeting() {
    if (welcomeShown) {
      return;
    }

    appendBubble(greeting, 'assistant');
    welcomeShown = true;
  }

  function openPanel() {
    if (!panel) {
      return;
    }

    panel.hidden = false;
    panel.setAttribute('aria-hidden', 'false');
    panel.style.setProperty('visibility', 'visible', 'important');
    panel.style.setProperty('opacity', '1', 'important');
    panel.style.setProperty('transform', 'translateY(0) scale(1)', 'important');
    panel.style.setProperty('pointer-events', 'auto', 'important');
    widget.classList.add('is-open');

    if (toggleButton) {
      toggleButton.setAttribute('aria-expanded', 'true');
    }

    ensureGreeting();

    window.setTimeout(() => {
      if (input && !isSubmitting) {
        input.focus();
      }
    }, 0);
  }

  function closePanel() {
    if (!panel) {
      return;
    }

    widget.classList.remove('is-open');
    panel.setAttribute('aria-hidden', 'true');
    panel.style.setProperty('visibility', 'hidden', 'important');
    panel.style.setProperty('opacity', '0', 'important');
    panel.style.setProperty('transform', 'translateY(12px) scale(0.98)', 'important');
    panel.style.setProperty('pointer-events', 'none', 'important');

    window.setTimeout(() => {
      if (!widget.classList.contains('is-open')) {
        panel.hidden = true;
      }
    }, 220);

    if (toggleButton) {
      toggleButton.setAttribute('aria-expanded', 'false');
    }
  }

  function togglePanel() {
    if (widget.classList.contains('is-open')) {
      closePanel();
      return;
    }

    openPanel();
  }

  async function sendQuestion(question) {
    const trimmedQuestion = String(question || '').trim();
    if (!trimmedQuestion || isSubmitting) {
      return;
    }

    appendBubble(trimmedQuestion, 'user');
    const typingNode = appendTyping();
    setBusy(true);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
          'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify({
          question: trimmedQuestion,
          path: window.location.pathname,
          title: document.title,
          currentPath: window.location.pathname,
          pageUrl: window.location.href
        })
      });

      let payload = null;
      try {
        payload = await response.json();
      } catch (_) {
        payload = null;
      }

      if (!response.ok || !payload || !payload.success) {
        throw new Error(payload?.error || errorLabel);
      }

      appendBubble(payload.answer || payload.response || errorLabel, 'assistant');
      renderSuggestions(payload.suggestions);
    } catch (error) {
      appendBubble(error?.message || errorLabel, 'assistant', 'website-assistant__message--status');
    } finally {
      if (typingNode && typingNode.parentNode) {
        typingNode.parentNode.removeChild(typingNode);
      }

      setBusy(false);
      if (input) {
        input.value = '';
        input.focus();
      }
    }
  }

  if (toggleButton) {
    toggleButton.addEventListener('click', togglePanel);
  }

  if (closeButton) {
    closeButton.addEventListener('click', closePanel);
  }

  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (input) {
        sendQuestion(input.value);
      }
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && widget.classList.contains('is-open')) {
      closePanel();
    }
  });

  document.addEventListener('click', (event) => {
    if (!widget.classList.contains('is-open')) {
      return;
    }

    if (!widget.contains(event.target)) {
      closePanel();
    }
  });
})();
