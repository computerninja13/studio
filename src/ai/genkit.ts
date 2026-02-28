import {genkit} from 'genkit';
// The googleAI plugin is temporarily removed to resolve a server-side
// authentication conflict with the Firebase Admin SDK.
// import {googleAI} from '@genkit-ai/google-genai';

export const ai = genkit({
  plugins: [/*googleAI()*/],
  // model: 'googleai/gemini-2.5-flash',
});
