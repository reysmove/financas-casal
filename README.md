# Finanças Alex & Allana

Controle financeiro do casal — React + Vite + Tailwind CSS, instalável como PWA.

```bash
npm install
npm run dev      # servidor local
npm run build    # gera a pasta dist
```

Os dados ficam no `localStorage` de cada aparelho. Toda a persistência está em
`src/services/storage.ts`, pronta para trocar por um adaptador do Supabase.

A publicação no GitHub Pages é automática a cada push na branch `main`.
