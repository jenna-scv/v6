
import { defineConfig } from 'vite';

export default defineConfig({
  define: {
    // This allows the code to reference process.env.API_KEY 
    // just like it does in the AI Studio environment.
    'process.env.API_KEY': JSON.stringify(process.env.API_KEY),
  },
});
