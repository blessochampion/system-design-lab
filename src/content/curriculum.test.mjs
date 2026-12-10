import test from 'node:test';import assert from 'node:assert/strict';import {curriculum,lessons,findLesson,searchCurriculum} from './curriculum.mjs';import {decodePreferences,loadPreferences,savePreferences} from './preferences.mjs';
test('canonical chapter count and unique lesson IDs',()=>{assert.equal(curriculum.length,20);assert.equal(new Set(lessons.map(l=>l.id)).size,lessons.length);assert.equal(findLesson('00.01').title,'What is a system?')});
test('search matches topics and chapters case insensitively',()=>{assert.ok(searchCurriculum('KAFKA').some(c=>c.id==='11'));assert.equal(searchCurriculum('inside a computer')[0].lessons.length,6);assert.equal(searchCurriculum('nonexistent topic').length,0)});
test('invalid or unavailable storage falls back safely',()=>{assert.deepEqual(decodePreferences('bad'),{theme:'system',lesson:'00.01'});assert.equal(decodePreferences('{"theme":"bad"}').theme,'system');assert.equal(loadPreferences(null).theme,'system');assert.equal(savePreferences(null,{}),false)});
test('preferences persist',()=>{let raw;const storage={setItem:(k,v)=>raw=v,getItem:()=>raw};assert.equal(savePreferences(storage,{theme:'dark',lesson:'01.02'}),true);assert.deepEqual(loadPreferences(storage),{theme:'dark',lesson:'01.02'})});

test('all 155 canonical IDs still match the documented titles', async () => {
  const { readFile } = await import('node:fs/promises');
  const outline = await readFile(new URL('../../CURRICULUM.md', import.meta.url), 'utf8');
  const documented = [...outline.matchAll(/^- (\d{2}\.\d{2}) (.+)$/gm)]
    .map(([, id, title]) => ({ id, title }));
  assert.equal(documented.length, 155);
  assert.deepEqual(lessons.map(({ id, title }) => ({ id, title })), documented);
  for (const chapter of curriculum) {
    assert.ok(chapter.lessons.every(({ id }) => id.startsWith(chapter.id + '.')));
  }
});

test('unknown lesson IDs fall back without discarding a valid theme', () => {
  for (const lesson of ['99.99', '', ' 01.02 ', 102, null]) {
    const raw = JSON.stringify({ theme: 'dark', lesson });
    assert.deepEqual(loadPreferences({ getItem: () => raw }), { theme: 'dark', lesson: '00.01' });
  }
  assert.deepEqual(decodePreferences('{"theme":"invalid","lesson":"01.02"}'),
    { theme: 'system', lesson: '01.02' });
});

test('each ready lesson has objectives, valid references and a registered renderer', async () => {
  const { lessonRenderers } = await import('../lessons/lesson-renderers.mjs');
  assert.equal(findLesson('00.01').status, 'ready');
  for (const lesson of lessons.filter(({ status }) => status === 'ready')) {
    assert.ok(lesson.objectives?.length > 0, lesson.id);
    assert.ok(lesson.objectives.every((objective) => typeof objective === 'string' && objective.trim()), lesson.id);
    assert.ok(lesson.sources?.length > 0, lesson.id);
    for (const { title, url } of lesson.sources) {
      assert.ok(typeof title === 'string' && title.trim(), lesson.id);
      assert.equal(new URL(url).protocol, 'https:', lesson.id);
    }
    assert.ok(Object.hasOwn(lessonRenderers, lesson.id), lesson.id);
    assert.equal(typeof lessonRenderers[lesson.id], 'function', lesson.id);
  }
});
