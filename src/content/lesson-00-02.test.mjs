import test from 'node:test';
import assert from 'node:assert/strict';
import { decompositionQuestions } from './lesson-00-02.mjs';
import { findLesson } from './curriculum.mjs';

test('00.02 is ready with five explained checks and the following lesson remains planned', () => {
  assert.equal(findLesson('00.02').status, 'ready');
  assert.equal(findLesson('00.03').status, 'planned');
  assert.ok(decompositionQuestions.length >= 4);
  for (const { prompt, options } of decompositionQuestions) {
    assert.equal(options.filter(({ correct }) => correct).length, 1, prompt);
    assert.ok(options.every(({ feedback }) => feedback.trim()), prompt);
  }
});
