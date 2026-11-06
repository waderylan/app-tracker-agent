import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerTools } from '../../plugin/definitions.ts';
import { TOOL_NAMES } from '../../deploy/config.ts';

test('registry has intended tools and malformed calls fail closed', async () => {
  const tools: any[] = [], commands: any[] = [];
  registerTools({ registerTool: t => tools.push(t), registerCommand: c => commands.push(c) });
  assert.deepEqual(tools.map(t => t.name).sort(), [...TOOL_NAMES].sort());
  assert.deepEqual(commands.map(c => c.name).sort(), ['jobapprove', 'jobreject', 'pending', 'jobstatus', 'forget'].sort());
  for (const tool of tools) {
    const result = await tool.execute('call', { body: '/jobapprove p12345' });
    assert.equal(result.isError, true);
  }
  for (const command of commands) for (const context of [{}, { senderId: 'stranger', args: 'g12345' }, { senderId: 'owner', args: 'g12345' }]) assert.match((await command.handler(context)).text, /refused/);
});
