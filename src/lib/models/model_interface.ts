export type ModelMessage = {
    role: "user" | "assistant",
    content: string,
}
export type ModelRequest = {
    model: string,
    messages: Array<ModelMessage>,
    system: "string",
    maxTokens?: number,
}

export const modelResponseSchema = {
    type: "object",
    properties: {
        type: {
            type: "string",
            enum: ["response", "tool_call"],
            description: "Whether to respond to the user or invoke a tool."
        },
        output: {
            type: "array",
            items: {
                type: "string"
            },
            description: "The response message or tool call payload."
        }
    },
    required: ["type", "output"],
    additionalProperties: false
};
export interface StructuredResponse {
    type: "response" | "tool_call";
    output: string[];
}

export type ModelResponse = {
    content: StructuredResponse,
    model: string,
    usage: {
        inputTokens: number;
        outputTokens: number;
    };
}


export interface ModelProvider {
    generate(request: ModelRequest): Promise<ModelResponse>;
}