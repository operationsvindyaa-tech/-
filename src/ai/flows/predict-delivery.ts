'use server';

/**
 * @fileOverview An AI agent for predicting water delivery amounts and times.
 *
 * - predictDelivery - A function that predicts future water delivery amounts and times.
 * - PredictDeliveryInput - The input type for the predictDelivery function.
 * - PredictDeliveryOutput - The return type for the predictDelivery function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PredictDeliveryInputSchema = z.object({
  historicalData: z
    .string()
    .describe(
      'Historical data of water delivery, including date, party name, load numbers, and delivery timings.'
    ),
  forecastDays: z
    .number()
    .describe('The number of days for which to forecast delivery amounts and times.')
    .default(7),
});
export type PredictDeliveryInput = z.infer<typeof PredictDeliveryInputSchema>;

const PredictDeliveryOutputSchema = z.object({
  forecast: z.string().describe('A forecast of water delivery amounts and times.'),
});
export type PredictDeliveryOutput = z.infer<typeof PredictDeliveryOutputSchema>;

export async function predictDelivery(input: PredictDeliveryInput): Promise<PredictDeliveryOutput> {
  return predictDeliveryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'predictDeliveryPrompt',
  input: {schema: PredictDeliveryInputSchema},
  output: {schema: PredictDeliveryOutputSchema},
  prompt: `You are an expert in predicting water delivery amounts and times based on historical data.

  Analyze the following historical data to predict water delivery for the next {{{forecastDays}}} days.
  Provide a detailed forecast including delivery amounts and estimated delivery timings for each day.
  Explain the trends and patterns you observed in the historical data that influenced your forecast.

  Historical Data:
  {{historicalData}}`,
});

const predictDeliveryFlow = ai.defineFlow(
  {
    name: 'predictDeliveryFlow',
    inputSchema: PredictDeliveryInputSchema,
    outputSchema: PredictDeliveryOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
