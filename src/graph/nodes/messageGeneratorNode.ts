import { getSystemPrompt, getUserPromptTemplate, MessageSchema } from '../../prompts/v1/messageGenerator.ts';
import { OpenRouterService } from '../../services/openRouterServices.ts';
import type { GraphState } from '../graph.ts';
import { AIMessage } from 'langchain';

export function createMessageGeneratorNode(llmClient: OpenRouterService) {
    return async (state: GraphState): Promise<Partial<GraphState>> => {
        console.log(`💬 Generating response message...`);

        try {
            const hasSuccesded = state.actionSuccess ? 'success' : 'error'
            const scenario = `${state.intent ?? 'unknown'}_${hasSuccesded}`;
            console.log(`➡️  Generating message for hasSuccesded: ${hasSuccesded}`);
            console.log(`➡️  Generating message for scenario: ${scenario}`);

            const details = {
                professionalName: state.professionalName,
                datetime: state.datetime,
                patientName: state.patientName,
                missingFields: state.missingFields,
                error: state.actionError ?? state.error,
            }

            const systemPrompt = getSystemPrompt()
            const userPrompt = getUserPromptTemplate({ scenario, details })

            const result = await llmClient.generateStructured(
                systemPrompt,
                userPrompt,
                MessageSchema,
            )

            console.log(`✅ Message generated successfully: `, result.data?.message ?? result.data ?? result);

            if (result.error) {
                console.warn('❌ Error from LLM response:', result.error);

                return {
                    messages: [
                        ...state.messages,
                        new AIMessage('Desculpe, errei.')
                    ],
                };
            }

            return {
                messages: [
                    ...state.messages,
                    new AIMessage(result.data!.message)
                ],
            };
        } catch (error) {
            console.error('❌ Error in messageGenerator node:', error);
            return {
                messages: [
                    ...state.messages,
                    new AIMessage('An error occurred while processing your request.')
                ],
            };
        }
    };
}
