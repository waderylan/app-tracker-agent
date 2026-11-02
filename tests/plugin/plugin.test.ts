import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerSkeleton } from '../../plugin/definitions.ts';
import { TOOL_NAMES } from '../../deploy/config.ts';

test('skeleton registers the intended tools and all command paths refuse action', async () => {
  const tools: any[] = [], commands: any[] = [];
  registerSkeleton({ registerTool: t => tools.push(t), registerCommand: c => commands.push(c) });
  assert.deepEqual(tools.map(t => t.name).sort(), [...TOOL_NAMES].sort());
  for (const tool of tools) {
    const result = await tool.execute('call', { body: '/approve p12345' });
    assert.equal(result.isError, true);
    assert.equal(result.details.implemented, false);
  }
  for (const command of commands) for (const context of [{}, { senderId: 'stranger', args: 'g12345' }, { senderId: 'owner', args: 'g12345' }]) assert.match((await command.handler(context)).text, /No action performed/);
});
