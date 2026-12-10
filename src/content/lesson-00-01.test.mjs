import test from 'node:test';
import assert from 'node:assert/strict';
import { systemQuestions } from './lesson-00-01.mjs';

test('every knowledge-check question has one correct answer and explains every choice', () => {
  assert.ok(systemQuestions.length >= 3);
  for (const question of systemQuestions) {
    assert.equal(question.options.filter(({ correct }) => correct).length, 1, question.prompt);
    assert.ok(question.options.every(({ feedback }) => feedback.length > 0), question.prompt);
  }
});
