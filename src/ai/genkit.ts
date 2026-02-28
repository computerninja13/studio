import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

export const ai = genkit({
  // The googleAI() plugin is temporarily disabled to resolve a server-side
  // authentication conflict with the Firebase Admin SDK. No active features
  // are currently using Genkit, so this is safe to do. This can be
  // re-enabled when AI features are added.
  plugins: [/*googleAI()*/],
  // model: 'googleai/gemini-2.5-flash',
});
