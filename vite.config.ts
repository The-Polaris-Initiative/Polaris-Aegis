import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
export default defineConfig(({isSsrBuild})=>({base:'/products/aegis/',plugins:[react(),tailwind()],build:{manifest:true,rollupOptions:{input:isSsrBuild?'src/server.tsx':'src/client.tsx',output:{entryFileNames:isSsrBuild?'server.js':'assets/aegis-[hash].js'}}}}));
