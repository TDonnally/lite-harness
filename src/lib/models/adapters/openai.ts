import OpenAI from "openai";
import {
    modelResponseSchema,
    type ModelProvider,
    type ModelRequest,
    type StructuredResponse,
    type ModelResponse
} from "../model_interface.js";

export class OpenAIAdapter implements ModelProvider {
    private client: OpenAI;

    constructor() {
        this.client = new OpenAI();
    }

    async generate(request: ModelRequest): Promise<ModelResponse> {
        const response = await this.client.responses.create({
            model: request.model,
            input: request.messages,
            instructions: request.system ?? "",
            max_output_tokens: request.maxTokens ?? 4096,
            text: {
                format: {
                    type: "json_schema",
                    name: "model_response",
                    schema: modelResponseSchema,
                    strict: false
                }
            }
        });

        return {
            content: JSON.parse(
                response.output_text
            ) as StructuredResponse,
            model: response.model,
            usage: {
                inputTokens: response.usage?.input_tokens ?? 0,
                outputTokens: response.usage?.output_tokens ?? 0,
            },
        };
    }
}
