interface RequestOptions {
  url: string;                          
  method?: "GET" | "POST" | "PUT" | "PATCH" | "UPDATE" | "DELETE";   
  timeout?: number;                     
  headers?: Record<string, string>;     
}

export async function requestWithRetries({
    url,
    method = "GET",
    headers = {},
    timeout = 10000,
}: RequestOptions): Promise<any> {
    const maxRetries = 3;
    const baseDelay = 1000;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeout);

        let response: Response | undefined;

        try {
            response = await fetch(url, {
                method: method,
                headers: headers,
        });

            if (!response.ok) {
                throw new Error(
                    `HTTP ${response.status}: ${response.statusText}`
                );
            }

            if (response.status === 204) return null;

            const contentType = response.headers.get("content-type");

            return contentType?.includes("application/json")
                ? await response.json()
                : await response.text();

        } catch (error) {
            const retryable =
                !response ||
                response.status === 408 ||
                response.status === 429 ||
                response.status >= 500;

            if (!retryable || attempt === maxRetries) {
                throw error;
            }
        } finally {
            clearTimeout(timer);
        }

        const delay = baseDelay * Math.pow(2, attempt);
        const jitter = Math.random() * 250;

        await new Promise(resolve => setTimeout(resolve, delay + jitter));
    }

    throw new Error("Request failed after maximum retries");
}