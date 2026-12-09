export type ModelMessage = {
    role: "user" | "assistant",
    content: string,
}
export type ModelRequest = {
    model: string,
    messages: Array<ModelMessage>,
    system: string,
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
                anyOf: [
                    { type: "string" },
                    {
                        type: "object",
                        properties: {
                            tool: { type: "string" },
                            arguments: {
                                type: "object",
                                additionalProperties: true
                            }
                        },
                        required: ["tool", "arguments"],
                        additionalProperties: false
                    }
                ]
            },
            description: "Response strings or tool calls with named JSON arguments."
        }
    },
    required: ["type", "output"],
    additionalProperties: false
};
export interface ToolCall {
    tool: string;
    arguments: Record<string, unknown>;
}

export type StructuredResponse =
    | { type: "response"; output: string[] }
    | { type: "tool_call"; output: ToolCall[] };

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
