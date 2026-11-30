import { Ollama } from "ollama";
import {
    modelResponseSchema,
    type ModelProvider,
    type ModelRequest,
    type StructuredResponse,
    type ModelResponse
} from "../model_interface.js";

export class OllamaAdapter implements ModelProvider {
    private client: Ollama;

    constructor() {
        this.client = new Ollama({
            host: process.env.OLLAMA_HOST ?? "http://localhost:11434"
        });
    }

    async generate(request: ModelRequest): Promise<ModelResponse> {
        const response = await this.client.chat({
            model: request.model,
            messages: [
                ...(request.system
                    ? [{ role: "system", content: request.system }]
                    : []),
                ...request.messages
            ],
            format: modelResponseSchema,
            stream: false,
            options: {
                num_predict: request.maxTokens ?? 4096
            }
        });

        return {
            content: JSON.parse(
                response.message.content
            ) as StructuredResponse,
            model: response.model,
            usage: {
                inputTokens: response.prompt_eval_count,
                outputTokens: response.eval_count,
            },
        };
    }
}