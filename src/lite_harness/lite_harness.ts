import { AnthropicAdapter } from "../lib/models/adapters/anthropic.js";
import { OpenAIAdapter } from "../lib/models/adapters/openai.js";
import { OllamaAdapter } from "../lib/models/adapters/ollama.js";
import { ModelRouter } from "../lib/router.js";

export interface ToolDefinition {
    description: string;
    parameters: Record<string, unknown>;
    execute: (
        args: Record<string, unknown>
    ) => unknown | Promise<unknown>;
}

export class LiteHarness {
    router: ModelRouter;
    constructor(
        tools: Map<string, ToolDefinition>
    ){
        this.router = new ModelRouter();

        this.router.register("anthropic", new AnthropicAdapter());
        this.router.register("openai", new OpenAIAdapter());
        this.router.register("ollama", new OllamaAdapter());
    }
    /**
     *  entrypoint function for harness
     *  */ 
    async startAgentLoop(input: string){
        const responseIsReady = false;

        do {
            const plan = await this.planNextStep
        } while (!responseIsReady)

    }
    async planNextStep(input: string): Promise<String>{
        return ""
    }
    async requestToolcall(input: string): Promise<string>{
        return ""
    }
}
