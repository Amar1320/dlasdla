(function renderMarketingPages() {
  if (!window.React || !window.ReactDOM || !window.htm) {
    return;
  }

  const rootElement = document.getElementById('marketing-page-root');
  const dataElement = document.getElementById('marketing-page-data');

  if (!rootElement || !dataElement) {
    return;
  }

  let page;

  try {
    page = JSON.parse(dataElement.textContent || '{}');
  } catch (error) {
    rootElement.innerHTML = '';
    return;
  }

  const {
    Fragment,
    useDeferredValue,
    useState,
    startTransition
  } = window.React;
  const html = window.htm.bind(window.React.createElement);
  const isArabic = document.documentElement.lang === 'ar';
  const runTransition = typeof startTransition === 'function'
    ? startTransition
    : function runImmediately(callback) {
      callback();
    };

  function SectionHeader(props) {
    return html`
      <div className="marketing-section-head">
        ${props.eyebrow
          ? html`<span className="marketing-eyebrow">${props.eyebrow}</span>`
          : null}
        <h2 className="marketing-section-title">${props.title}</h2>
        ${props.subtitle
          ? html`<p className="marketing-section-subtitle">${props.subtitle}</p>`
          : null}
      </div>
    `;
  }

  function ActionButtons(props) {
    return html`
      <div className="marketing-actions">
        <a className="marketing-btn marketing-btn-primary" href=${props.primary.href}>
          ${props.primary.label}
        </a>
        <a className="marketing-btn marketing-btn-secondary" href=${props.secondary.href}>
          ${props.secondary.label}
        </a>
      </div>
    `;
  }

  function Hero(props) {
    return html`
      <section className="marketing-hero">
        <div className="marketing-hero-copy marketing-hero-panel">
          <span className="marketing-eyebrow">${props.page.hero.eyebrow}</span>
          <h1 className="marketing-title">${props.page.hero.title}</h1>
          <p className="marketing-subtitle">${props.page.hero.subtitle}</p>
          <div className="marketing-badges">
            ${props.page.hero.badges.map((badge) => html`
              <span key=${badge} className="marketing-badge">${badge}</span>
            `)}
          </div>
          <${ActionButtons}
            primary=${props.page.hero.primaryAction}
            secondary=${props.page.hero.secondaryAction}
          />
        </div>

        <aside className="marketing-hero-panel">
          <h2 className="marketing-panel-title">
            ${isArabic ? 'ملخص سريع' : 'Quick Snapshot'}
          </h2>
          <p className="marketing-panel-copy">
            ${isArabic
              ? 'هذه الصفحة تجمع أهم النقاط التي تحتاجها لتفهم الفكرة بسرعة قبل الانتقال للخطوة التالية.'
              : 'This page pulls the most important ideas together so you can understand the product quickly before taking the next step.'}
          </p>

          <div className="marketing-stat-grid">
            ${props.page.stats.map((stat) => html`
              <div key=${stat.label} className="marketing-stat-card">
                <span className="marketing-stat-value">${stat.value}</span>
                <span className="marketing-stat-label">${stat.label}</span>
                <div className="marketing-stat-description">${stat.description}</div>
              </div>
            `)}
          </div>
        </aside>
      </section>
    `;
  }

  function IntroSection(props) {
    return html`
      <section className="marketing-section">
        <div className="marketing-split">
          <div className="marketing-hero-panel marketing-rich-text">
            <h2 className="marketing-section-title">${props.section.title}</h2>
            ${props.section.paragraphs.map((paragraph) => html`
              <p key=${paragraph}>${paragraph}</p>
            `)}
          </div>

          <div className="marketing-highlight-box">
            <h3 className="marketing-highlight-title">${props.section.highlightTitle}</h3>
            <ul className="marketing-bullet-list">
              ${props.section.highlights.map((item) => html`
                <li key=${item}>${item}</li>
              `)}
            </ul>
          </div>
        </div>
      </section>
    `;
  }

  function CardGridSection(props) {
    return html`
      <section className="marketing-section">
        <${SectionHeader}
          eyebrow=${props.section.eyebrow}
          title=${props.section.title}
          subtitle=${props.section.subtitle}
        />
        <div className="marketing-grid">
          ${props.items.map((item) => html`
            <article key=${item.title} className="marketing-card">
              <h3 className="marketing-card-title">${item.title}</h3>
              <p className="marketing-card-body">${item.description}</p>
            </article>
          `)}
        </div>
      </section>
    `;
  }

  function TimelineSection(props) {
    return html`
      <section className="marketing-section">
        <${SectionHeader}
          eyebrow=${props.section.eyebrow}
          title=${props.section.title}
          subtitle=${props.section.subtitle}
        />
        <div className="marketing-timeline">
          ${props.section.items.map((item) => html`
            <article key=${item.step + item.title} className="marketing-timeline-item">
              <span className="marketing-step">${item.step}</span>
              <div>
                <h3 className="marketing-timeline-title">${item.title}</h3>
                <p className="marketing-timeline-body">${item.description}</p>
              </div>
            </article>
          `)}
        </div>
      </section>
    `;
  }

  function ChecklistSection(props) {
    return html`
      <section className="marketing-section">
        <div className="marketing-hero-panel">
          <${SectionHeader}
            eyebrow=${props.section.eyebrow}
            title=${props.section.title}
            subtitle=${props.section.subtitle}
          />
          <ul className="marketing-checklist">
            ${props.section.items.map((item) => html`
              <li key=${item}>${item}</li>
            `)}
          </ul>
        </div>
      </section>
    `;
  }

  function SupportPanel(props) {
    return html`
      <section className="marketing-section">
        <${SectionHeader}
          eyebrow=${props.section.eyebrow}
          title=${props.section.title}
          subtitle=${props.section.subtitle}
        />
        <div className="marketing-support-grid">
          ${props.section.cards.map((card) => html`
            <article key=${card.title} className="marketing-card">
              <h3 className="marketing-card-title">${card.title}</h3>
              <p className="marketing-card-body">${card.description}</p>
              <div className="marketing-actions">
                <a className="marketing-btn marketing-btn-secondary" href=${card.action.href}>
                  ${card.action.label}
                </a>
              </div>
            </article>
          `)}
        </div>
      </section>
    `;
  }

  function FinalCta(props) {
    return html`
      <section className="marketing-section">
        <div className="marketing-final-cta">
          <div className="marketing-final-copy">
            <h2 className="marketing-final-title">${props.section.title}</h2>
            <p className="marketing-final-body">${props.section.description}</p>
          </div>
          <${ActionButtons}
            primary=${props.section.primaryAction}
            secondary=${props.section.secondaryAction}
          />
        </div>
      </section>
    `;
  }

  function FaqExplorer(props) {
    const [query, setQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState('all');
    const [openId, setOpenId] = useState(props.page.faqItems[0] ? props.page.faqItems[0].id : null);
    const deferredQuery = useDeferredValue(query);
    const normalizedQuery = deferredQuery.trim().toLowerCase();

    const filteredItems = props.page.faqItems.filter((item) => {
      const categoryMatches = activeCategory === 'all' || item.category === activeCategory;
      if (!categoryMatches) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      return [item.question, item.answer, item.tag]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalizedQuery));
    });

    const visibleOpenId = filteredItems.some((item) => item.id === openId)
      ? openId
      : (filteredItems[0] ? filteredItems[0].id : null);

    return html`
      <section className="marketing-section">
        <${SectionHeader}
          eyebrow=${isArabic ? 'قاعدة المعرفة' : 'Knowledge Base'}
          title=${isArabic ? 'ابحث، صفِّ، وافتح الإجابة التي تريدها' : 'Search, filter, and open the answer you need'}
          subtitle=${isArabic
            ? 'اكتب كلمة مفتاحية أو اختر التصنيف الأقرب لسؤالك.'
            : 'Type a keyword or pick the category that best matches your question.'}
        />

        <input
          className="marketing-search"
          type="search"
          value=${query}
          placeholder=${isArabic ? 'ابحث في الأسئلة...' : 'Search the questions...'}
          onInput=${(event) => {
            const nextValue = event.target.value;
            runTransition(function updateSearch() {
              setQuery(nextValue);
            });
          }}
        />

        <div className="marketing-chip-row">
          ${props.page.categories.map((category) => html`
            <button
              key=${category.id}
              type="button"
              className=${`marketing-chip ${activeCategory === category.id ? 'is-active' : ''}`}
              onClick=${() => setActiveCategory(category.id)}
            >
              ${category.label}
            </button>
          `)}
        </div>

        <div className="marketing-faq-list">
          ${filteredItems.length
            ? filteredItems.map((item) => {
              const isOpen = visibleOpenId === item.id;

              return html`
                <article key=${item.id} className=${`marketing-faq-item ${isOpen ? 'is-open' : ''}`}>
                  <button
                    type="button"
                    className="marketing-faq-button"
                    aria-expanded=${isOpen}
                    onClick=${() => setOpenId(isOpen ? null : item.id)}
                  >
                    <div className="marketing-faq-question-wrap">
                      <span className="marketing-faq-tag">${item.tag}</span>
                      <span className="marketing-faq-question">${item.question}</span>
                    </div>
                    <span className="marketing-faq-toggle">+</span>
                  </button>
                  ${isOpen
                    ? html`<div className="marketing-faq-answer">${item.answer}</div>`
                    : null}
                </article>
              `;
            })
            : html`
              <div className="marketing-empty">
                ${isArabic
                  ? 'لا توجد نتائج مطابقة حالياً. جرّب كلمة أخرى أو غيّر التصنيف.'
                  : 'No matching results yet. Try another keyword or switch the category.'}
              </div>
            `}
        </div>
      </section>
    `;
  }

  function BlogExplorer(props) {
    const [activeCategory, setActiveCategory] = useState('all');
    const visiblePosts = props.page.posts.filter((post) => (
      activeCategory === 'all' || post.category === activeCategory
    ));

    return html`
      <section className="marketing-section">
        <${SectionHeader}
          eyebrow=${isArabic ? 'محتوى عملي' : 'Practical Content'}
          title=${isArabic ? 'اختر الموضوع الأقرب لمرحلتك الحالية' : 'Choose the topic that matches your current stage'}
          subtitle=${isArabic
            ? 'كل بطاقة هنا عبارة عن سؤال حقيقي مع إجابة مختصرة وخلاصة عملية.'
            : 'Each card starts from a real question and ends with a practical takeaway.'}
        />

        <div className="marketing-chip-row">
          ${props.page.categories.map((category) => html`
            <button
              key=${category.id}
              type="button"
              className=${`marketing-chip ${activeCategory === category.id ? 'is-active' : ''}`}
              onClick=${() => setActiveCategory(category.id)}
            >
              ${category.label}
            </button>
          `)}
        </div>

        <div className="marketing-post-grid">
          ${visiblePosts.length
            ? visiblePosts.map((post) => html`
              <article key=${post.id} className="marketing-post-card">
                <div className="marketing-post-meta">
                  <span className="marketing-pill">${post.readTime}</span>
                  <span className="marketing-pill">
                    ${(props.page.categories.find((category) => category.id === post.category) || {}).label}
                  </span>
                </div>
                <h3 className="marketing-post-title">${post.question}</h3>
                <p className="marketing-post-answer">${post.answer}</p>
                <ul className="marketing-post-points">
                  ${post.points.map((item) => html`<li key=${item}>${item}</li>`)}
                </ul>
                <div className="marketing-post-takeaway">${post.takeaway}</div>
              </article>
            `)
            : html`
              <div className="marketing-empty">
                ${isArabic
                  ? 'لا توجد مقالات ضمن هذا التصنيف حالياً.'
                  : 'There are no articles in this category yet.'}
              </div>
            `}
        </div>
      </section>
    `;
  }

  function QuickAnswers(props) {
    return html`
      <section className="marketing-section">
        <${SectionHeader}
          eyebrow=${props.section.eyebrow}
          title=${props.section.title}
          subtitle=${props.section.subtitle}
        />
        <div className="marketing-quick-grid">
          ${props.section.items.map((item) => html`
            <article key=${item.question} className="marketing-quick-card">
              <h3 className="marketing-quick-title">${item.question}</h3>
              <p className="marketing-quick-answer">${item.answer}</p>
            </article>
          `)}
        </div>
      </section>
    `;
  }

  function AboutPage(props) {
    return html`
      <${Fragment}>
        <${Hero} page=${props.page} />
        <${IntroSection} section=${props.page.intro} />
        <${CardGridSection} section=${props.page.pillars} items=${props.page.pillars.items} />
        <${TimelineSection} section=${props.page.timeline} />
        <${CardGridSection} section=${props.page.spotlight} items=${props.page.spotlight.cards} />
        <${FinalCta} section=${props.page.cta} />
      </${Fragment}>
    `;
  }

  function SystemPage(props) {
    return html`
      <${Fragment}>
        <${Hero} page=${props.page} />
        <${CardGridSection} section=${props.page.architecture} items=${props.page.architecture.items} />
        <${TimelineSection} section=${props.page.flow} />
        <${CardGridSection} section=${props.page.rules} items=${props.page.rules.cards} />
        <${ChecklistSection} section=${props.page.checklist} />
        <${FinalCta} section=${props.page.cta} />
      </${Fragment}>
    `;
  }

  function FaqPage(props) {
    return html`
      <${Fragment}>
        <${Hero} page=${props.page} />
        <${FaqExplorer} page=${props.page} />
        <${SupportPanel} section=${props.page.supportPanel} />
        <${FinalCta} section=${props.page.cta} />
      </${Fragment}>
    `;
  }

  function BlogPage(props) {
    return html`
      <${Fragment}>
        <${Hero} page=${props.page} />
        <${BlogExplorer} page=${props.page} />
        <${QuickAnswers} section=${props.page.quickAnswers} />
        <${FinalCta} section=${props.page.cta} />
      </${Fragment}>
    `;
  }

  function App(props) {
    const renderers = {
      about: AboutPage,
      system: SystemPage,
      faq: FaqPage,
      blog: BlogPage
    };
    const Renderer = renderers[props.page.slug] || AboutPage;

    return html`
      <div className="container marketing-page">
        <${Renderer} page=${props.page} />
      </div>
    `;
  }

  window.ReactDOM.createRoot(rootElement).render(html`<${App} page=${page} />`);
})();
