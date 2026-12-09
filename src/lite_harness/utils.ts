import { type LiteHarness } from "./lite_harness.js";

export function addToolstoSystemPrompt(system:string, harness: LiteHarness): string {
    const tools = Array.from(harness.tools.entries()).map(
        ([name, tool]) => ({
            name,
            description: tool.description,
            parameters: tool.parameters,
        })
    );

    return `
        ${system}

        ## Available Tools

        ${JSON.stringify(tools, null, 2)}

        ## Instructions

        - Use tools when necessary to fulfill the user's request.
        - Only invoke tools listed in Available Tools.
        - Use each tool's parameter name and type when constructing its arguments.
        - Do not pass undeclared arguments.
        - To invoke tools, return type "tool_call" with an array
        of objects in output, each with a "tool" name and an "arguments"
        object containing the arguments for that tool.
        - Multiple independent tools may be invoked simultaneously.
        - Tool results will be provided in subsequent messages.
        - Once you have sufficient information, return type "response".
        - Do not repeatedly invoke tools unless necessary.
        `.trim();
}
