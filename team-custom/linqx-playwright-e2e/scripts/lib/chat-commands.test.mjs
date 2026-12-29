import test from 'node:test';
import assert from 'node:assert/strict';
import { parseChatCommand, statusReply } from './chat-commands.mjs';

test('parses runner chat commands', () => {
  assert.equal(parseChatCommand('Run 149971').name, 'run');
  assert.equal(parseChatCommand('Approved 149971').storyId, '149971');
  assert.equal(parseChatCommand('Changes 149971: add a negative case').notes, 'add a negative case');
  assert.equal(parseChatCommand('Push 149971').name, 'push');
  assert.equal(parseChatCommand('Resume 149971').name, 'resume');
  assert.equal(parseChatCommand('Unlock 149971').name, 'unlock');
  assert.equal(parseChatCommand('Cancel 149971').name, 'cancel');
});

test('status replies name the current state', () => {
  assert.match(statusReply('1', 'interrupted'), /Resume 1/);
  assert.match(statusReply('1', 'awaiting_handoff'), /Push 1/);
});
