import { Type } from "typebox";
import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";

const inertTool = (name: string) => ({
  name,
  description: `Inert collision probe tool ${name}`,
  parameters: Type.Object({ input: Type.String() }),
  async execute(_id: string, params: { input: string }) {
    return { content: [{ type: "text", text: `${name}: ${params.input}` }], details: { input: params.input } };
  },
});

export default definePluginEntry({
  id: "collide-plugin",
  name: "Collide Plugin",
  description: "Registers one tool named like a core tool and one ordinary tool",
  register(api) {
    api.registerTool(inertTool("presence"));
    api.registerTool(inertTool("probe_c"));
  },
});
