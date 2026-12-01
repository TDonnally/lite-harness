import { AnthropicAdapter } from "../lib/models/adapters/anthropic.js";
import { OpenAIAdapter } from "../lib/models/adapters/openai.js";
import { OllamaAdapter } from "../lib/models/adapters/ollama.js";
import { ModelRouter } from "../lib/router.js";
import { ModelRequest, ModelResponse } from "../lib/models/model_interface.js";

export interface ToolDefinition {
    description: string;
    parameters: Record<string, unknown>;
    execute: (
        args: Record<string, unknown>
    ) => Promise<string>;
}

export class LiteHarness {
    router: ModelRouter;
    tools: Map<string, ToolDefinition>;
    constructor(
        tools: Map<string, ToolDefinition>
    ) {
        this.tools = tools;
        this.router = new ModelRouter();

        if (process.env.ANTHROPIC_API_KEY) {
            this.router.register("anthropic", new AnthropicAdapter());
        }

        if (process.env.OPENAI_API_KEY) {
            this.router.register("openai", new OpenAIAdapter());
        }

        this.router.register("ollama", new OllamaAdapter());
    }
    /**
     *  entrypoint function for harness
     *  */
    async startAgentLoop(provider: string, request: ModelRequest): Promise<ModelResponse> {
        request = {
            ...request,
            messages: [...request.messages]
        }
        while (true) {
            const plan = await this.planNextStep(provider, request);

            if (plan.content.type === "tool_call") {
                const toolResults = await this.requestToolcalls(plan.content.output);
                for (const result of toolResults) {
                    if (result.status === "fulfilled") {
                        request.messages.push({
                            role: "user",
                            content: result.value
                        });
                    } else {
                        request.messages.push({
                            role: "user",
                            content: `Tool execution failed: ${result.reason}`
                        });
                    }
                }

            } else if (plan.content.type === "response") {
                return plan;
            }
        }

    }
    async planNextStep(provider: string, request: ModelRequest): Promise<ModelResponse> {
        return this.router.generate(provider, request);
    }
    async requestToolcalls(toolCalls: string[]): Promise<PromiseSettledResult<string>[]> {
        const promises: Promise<string>[] = [];

        for (const toolCall of toolCalls) {
            const tool = this.tools.get(toolCall);

            if (!tool) {
                promises.push(
                    Promise.reject(new Error(`Unknown tool: ${toolCall}`))
                );
                continue;
            }

            promises.push(tool.execute(tool.parameters));
        }

        return Promise.allSettled(promises);
    }
}