import { ModelProvider, ModelRequest, ModelResponse } from "./models/model_interface.js";

export class ModelRouter {
    private providers = new Map<string, ModelProvider>();

    register(name: string, provider: ModelProvider): void {
        this.providers.set(name, provider);
    }

    async generate(
        provider: string,
        request: ModelRequest
    ): Promise<ModelResponse> {
        const adapter = this.providers.get(provider);

        if (!adapter) {
            throw new Error(
                `Provider "${provider}" is not configured. ` +
                `Check your environment variables.`
            );
        }

        return adapter.generate(request);
    }
}