import { appendFileSync } from "node:fs";
import { Type } from "typebox";
import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";

const inertTool = (name: string) => ({
  name,
  description: `Inert probe tool ${name}`,
  parameters: Type.Object({ input: Type.String() }),
  async execute(_id: string, params: { input: string }) {
    return { content: [{ type: "text", text: `${name}: ${params.input}` }], details: { input: params.input } };
  },
});

export default definePluginEntry({
  id: "probe-plugin",
  name: "Probe Plugin",
  description: "Two inert tools and one command for the tool-policy probe",
  register(api) {
    api.registerTool(inertTool("probe_a"));
    api.registerTool(inertTool("probe_b"));
    api.registerCommand({
      name: "probe",
      description: "Report the command handler context fields",
      handler: async (context: Record<string, unknown>) => {
        const text = `fields: ${Object.entries(context).map(([key, value]) => `${key}:${typeof value}`).sort().join(",")}|sender=${context.senderId}|channel=${context.channel}|authorized=${context.isAuthorizedSender}|owner=${context.senderIsOwner}`;
        appendFileSync("/tmp/probe-commands.log", `${text}\n`);
        return { text };
      },
    });
  },
});
