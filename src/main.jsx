import React, { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { version } from '../package.json';
import { curriculum, lessons, findLesson, searchCurriculum } from './content/curriculum.mjs';
import { loadPreferences, savePreferences } from './content/preferences.mjs';
import ExperimentFrame from './components/ExperimentFrame.jsx';
import CapacityPreview from './lessons/CapacityPreview.jsx';
import BankAccountPlayground from './lessons/BankAccountPlayground.jsx';
import { lessonRenderers } from './lessons/lesson-renderers.mjs';
import './style.css';

const lessonViews = Object.fromEntries(Object.entries(lessonRenderers).map(([id, load]) => [id, lazy(load)]));

function storage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function App() {
  const [prefs, setPrefs] = useState(() => loadPreferences(storage()));
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(() => ({ [prefs.lesson.split('.')[0]]: true }));
  const [searchCollapsed, setSearchCollapsed] = useState({});
  const [preview, setPreview] = useState(null);
  const main = useRef(null);
  const selected = findLesson(prefs.lesson);
  const Lesson = selected.status === 'ready' ? lessonViews[selected.id] : null;
  const index = lessons.indexOf(selected);
  const chapter = curriculum.find(({ id }) => id === selected.id.split('.')[0]);
  const matches = searchCurriculum(search);
  const searching = search.trim() !== '';

  useLayoutEffect(() => {
    if (preview === 'bank') main.current.focus();
  }, [preview]);

  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme;
    savePreferences(storage(), prefs);
  }, [prefs]);

  function navigate(id) {
    setPreview(null);
    setPrefs((previous) => ({ ...previous, lesson: id }));
    setExpanded((previous) => ({ ...previous, [id.split('.')[0]]: true }));
    window.scrollTo(0, 0);
  }

  function toggleChapter(id) {
    const update = searching ? setSearchCollapsed : setExpanded;
    update((previous) => ({ ...previous, [id]: !previous[id] }));
  }

  return (
    <>
      <a className="skip" href="#main">Skip to lesson</a>
      <div className="shell">
        <aside>
          <div className="brand"><span>◈</span> systems.lab<small>FIRST PRINCIPLES / v{version}</small></div>
          <label className="search-label" htmlFor="search">Find a concept</label>
          <input id="search" className="search" placeholder="Search curriculum…" value={search}
            onChange={(event) => { setSearch(event.target.value); setSearchCollapsed({}); }} />
          <button className="preview-link engine-demo-link"
            aria-current={preview === 'bank' ? 'page' : undefined} onClick={() => setPreview('bank')}>
            Experimental bank account engine demo
          </button>
          <div className="nav-title">CURRICULUM · {curriculum.length} CHAPTERS</div>
          <nav aria-label="Curriculum">
            {matches.map((item) => {
              const open = searching ? !searchCollapsed[item.id] : !!expanded[item.id];
              return (
                <div key={item.id} className="chapter">
                  <button className="chapter-toggle" aria-expanded={open} onClick={() => toggleChapter(item.id)}>
                    <span>{item.id}</span>{item.title}<span aria-hidden="true">{open ? '−' : '+'}</span>
                  </button>
                  {open && <div className="lesson-list">
                    {item.lessons.map((lesson) => {
                      const current = !preview && selected.id === lesson.id;
                      return <button key={lesson.id} aria-current={current ? 'page' : undefined}
                        className={current ? 'active' : undefined} onClick={() => navigate(lesson.id)}>
                        {lesson.title}
                      </button>;
                    })}
                  </div>}
                </div>
              );
            })}
            {!matches.length && <p>No matching topics.</p>}
          </nav>
          <button className="preview-link" aria-current={preview === 'capacity' ? 'page' : undefined}
            onClick={() => { setPreview('capacity'); window.scrollTo(0, 0); }}>
            Open legacy capacity lab ↗
          </button>
        </aside>
        <main id="main" ref={main} tabIndex={-1}>
          <header>
            <span>LEARNING WORKSPACE</span>
            <label>Theme <select value={prefs.theme}
              onChange={(event) => setPrefs((previous) => ({ ...previous, theme: event.target.value }))}>
              <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
            </select></label>
          </header>
          {preview === 'bank' ? <BankAccountPlayground /> : preview === 'capacity' ?
            <ExperimentFrame title="Capacity playground" description="Preserved from v0.1; not part of the completed curriculum yet.">
              <CapacityPreview />
            </ExperimentFrame> : <>
              <p className="eyebrow">CHAPTER {chapter.id} / {selected.id}</p>
              <h1>{selected.title}</h1>
              <p className="intro">{chapter.title} · Lesson {index + 1} of {lessons.length}</p>
              {Lesson ? (
                <Suspense fallback={<p role="status">Loading lesson…</p>}>
                  <Lesson key={selected.id} lesson={selected} />
                </Suspense>
              ) : (
                <>
                  <section className="panel">
                    <p className="eyebrow">PLANNED LESSON</p>
                    <h2>Coming in a future chapter update</h2>
                    <p>We're building the curriculum in order. This page reserves the lesson's place in the learning path; content and experiments are not yet implemented.</p>
                    <p className="note">No lesson completion is recorded until the lesson is ready.</p>
                  </section>
                  <section className="panel">
                    <h2>How you will learn</h2>
                    <div className="learning-flow">{['Understand', 'Predict', 'Experiment', 'Explain', 'Apply'].map((stage, position) =>
                      <div key={stage}><small>0{position + 1}</small><strong>{stage}</strong></div>)}</div>
                  </section>
                </>
              )}
              <div className="lesson-footer">
                <button disabled={index === 0} onClick={() => navigate(lessons[index - 1].id)}>← Previous</button>
                <button disabled={index === lessons.length - 1} onClick={() => navigate(lessons[index + 1].id)}>Next →</button>
              </div>
            </>}
          <footer>System Design Lab · Local-first</footer>
        </main>
      </div>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
