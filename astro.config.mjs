import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'
import node from '@astrojs/node'
export default defineConfig({output:'server',vite:{plugins:[tailwindcss()]},adapter:node({mode:'standalone',bodySizeLimit:16777216}),devToolbar:{enabled:false}})
