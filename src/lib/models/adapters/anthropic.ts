import Anthropic from '@anthropic-ai/sdk';
import {
    modelResponseSchema,
    type ModelProvider,
    type ModelRequest,
    type StructuredResponse,
    type ModelResponse
} from "../model_interface.js";

export class AnthropicAdapter implements ModelProvider {
    private client: Anthropic;
    constructor() {
        this.client = new Anthropic();
    }

    async generate(request: ModelRequest): Promise<ModelResponse> {
        const response = await this.client.messages.create({
            model: request.model,
            messages: request.messages,
            system: request.system ?? "",
            max_tokens: request.maxTokens ?? 4096,
            output_config: {
                format: {
                    type: "json_schema",
                    schema: modelResponseSchema
                }
            }
        });

        return {
            content: JSON.parse(
                response.content
                    .map(block => block.type === "text" ? block.text : "")
                    .join("")
            ) as StructuredResponse,
            model: response.model,
            usage: {
                inputTokens: response.usage.input_tokens,
                outputTokens: response.usage.output_tokens,
            },
        };
    }
}