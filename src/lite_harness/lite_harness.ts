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
    ) => Promise<"string">;
}

export class LiteHarness {
    router: ModelRouter;
    tools: Map<string, ToolDefinition>;
    constructor(
        tools: Map<string, ToolDefinition>
    ){  
        this.tools = tools;
        this.router = new ModelRouter();

        this.router.register("anthropic", new AnthropicAdapter());
        this.router.register("openai", new OpenAIAdapter());
        this.router.register("ollama", new OllamaAdapter());
    }
    /**
     *  entrypoint function for harness
     *  */ 
    async startAgentLoop(provider: string, request: ModelRequest): Promise<ModelResponse>{
        while (true) {
            const plan = await this.planNextStep(provider, request);
            
            if (plan.content.type === "tool_call") {
                await this.requestToolcalls(plan.content.output); 
            } else if (plan.content.type === "response") {
                return plan;
            }
        }

    }
    async planNextStep(provider: string, request: ModelRequest): Promise<ModelResponse>{
        return this.router.generate(provider, request);
    }
    async requestToolcalls(toolCalls:Array<string>): Promise<PromiseSettledResult<"string">[]>{
        const promises = toolCalls
            .map((toolCall) => this.tools.get(toolCall))
            .filter((tool): tool is ToolDefinition => tool !== undefined)
            .map((tool) => tool.execute(tool.parameters)); 

        const results = await Promise.allSettled(promises);

        return results
    }
}