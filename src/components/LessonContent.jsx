import React, { useId, useState } from 'react';

export function LessonSection({ title, children }) {
  return <section className="panel lesson-section"><h2>{title}</h2>{children}</section>;
}

export function LessonContent({ lesson, children }) {
  return (
    <article className="lesson-content" aria-label={lesson.title}>
      <LessonSection title="Learning objectives">
        <ul>{lesson.objectives.map((objective) => <li key={objective}>{objective}</li>)}</ul>
      </LessonSection>
      {children}
      <LessonSection title="References and further reading">
        <ul>{lesson.sources.map(({ title, url }) => <li key={url}><a href={url}>{title}</a></li>)}</ul>
      </LessonSection>
    </article>
  );
}

function Question({ question }) {
  const name = useId();
  const [selected, setSelected] = useState(null);
  const [checked, setChecked] = useState(null);
  return (
    <fieldset className="lesson-question">
      <legend>{question.prompt}</legend>
      {question.options.map(({ label }, index) => (
        <label key={label}>
          <input type="radio" name={name} checked={selected === index}
            onChange={() => { setSelected(index); setChecked(null); }} /> {label}
        </label>
      ))}
      <button type="button" disabled={selected === null} onClick={() => setChecked(selected)}>Check answer</button>
      {checked !== null && <p role="status">
        <strong>{question.options[checked].correct ? 'Correct. ' : 'Try again. '}</strong>
        {question.options[checked].feedback}
      </p>}
    </fieldset>
  );
}

export function KnowledgeCheck({ questions }) {
  return (
    <LessonSection title="Knowledge check">
      {questions.map((question) => <Question key={question.prompt} question={question} />)}
    </LessonSection>
  );
}
