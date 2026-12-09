import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,step} from './simulation.mjs';
test('under capacity, no waiting',()=>{const s=step(initial(),{arrival:3,capacity:5,workers:1,buffer:10}); assert.equal(s.completed,3);assert.equal(s.queued,0);});
test('overload fills bounded queue and sheds excess',()=>{let s=initial();for(let i=0;i<4;i++)s=step(s,{arrival:10,capacity:3,workers:1,buffer:10});assert.equal(s.queued,10);assert.equal(s.completed,12);assert.equal(s.dropped,18);assert.equal(s.arrived,s.completed+s.dropped+s.queued);});
test('scaling drains queue',()=>{let s=step(initial(),{arrival:10,capacity:3,workers:1,buffer:10});s=step(s,{arrival:0,capacity:3,workers:3,buffer:10});assert.equal(s.queued,0);assert.equal(s.completed,10);});
