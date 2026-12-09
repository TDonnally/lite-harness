import { AnthropicAdapter } from "../lib/models/adapters/anthropic.js";
import { OpenAIAdapter } from "../lib/models/adapters/openai.js";
import { OllamaAdapter } from "../lib/models/adapters/ollama.js";
import { ModelRouter } from "../lib/router.js";
import { ModelRequest, ModelResponse, ToolCall } from "../lib/models/model_interface.js";
import { addToolstoSystemPrompt } from "./utils.js";

export type ToolParameterTypes = "string" | "number" | "integer" | "boolean" | "null" | "array" | "object";

export type ToolParameter = {
    name: string; 
    type: ToolParameterTypes;
    required?: boolean;
}

export interface ToolDefinition {
    description: string;
    parameters?: ToolParameter;
    execute: (
        args: Record<string, unknown>
    ) => Promise<string>;
}

export class LiteHarness {
    router: ModelRouter;
    tools: Map<string, ToolDefinition>;
    systemPrompt: string; 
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
        this.systemPrompt = addToolstoSystemPrompt("", this);
    }
    /**
     *  entrypoint function for harness
     *  */
    async startAgentLoop(provider: string, request: ModelRequest): Promise<ModelResponse> {
        request = {
            ...request,
            system: this.systemPrompt,
            messages: [...request.messages]
        }
        while (true) {
            const plan = await this.planNextStep(provider, request);

            if (plan.content.type === "tool_call") {
                request.messages.push({
                    role: "assistant",
                    content: JSON.stringify(plan.content)
                });
                const toolResults = await this.requestToolcalls(plan.content.output);
                for (const [index, result] of toolResults.entries()) {
                    request.messages.push({
                        role: "user",
                        content: JSON.stringify({
                            type: "tool_result",
                            tool: plan.content.output[index].tool,
                            status: result.status,
                            output: result.status === "fulfilled"
                                ? result.value
                                : String(result.reason)
                        })
                    });
                }

            } else if (plan.content.type === "response") {
                return plan;
            }
        }

    }
    private async planNextStep(provider: string, request: ModelRequest): Promise<ModelResponse> {
        return this.router.generate(provider, request);
    }
    private async requestToolcalls(toolCalls: ToolCall[]): Promise<PromiseSettledResult<string>[]> {
        const promises: Promise<string>[] = [];

        for (const toolCall of toolCalls) {
            const tool = this.tools.get(toolCall.tool);

            if (!tool) {
                promises.push(
                    Promise.reject(new Error(`Unknown tool: ${toolCall.tool}`))
                );
                continue;
            }

            promises.push(tool.execute(toolCall.arguments));
        }

        return Promise.allSettled(promises);
    }    
}
