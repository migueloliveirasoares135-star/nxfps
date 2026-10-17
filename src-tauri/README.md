# NXFPS Desktop

O shell nativo usa Tauri 2 e reaproveita o frontend React/Vite existente.

## Desenvolvimento

```bash
pnpm desktop:dev
```

## Build do instalador Windows

```bash
pnpm desktop:build
```

O instalador NSIS será gerado em `src-tauri/target/release/bundle/nsis/`.

## Estado atual

- Janela nativa configurada para 1180x760;
- Frontend servido em `http://localhost:3000` durante o desenvolvimento;
- Build usa `dist/public`;
- Permissões Tauri mantidas no mínimo (`core:default`);
- Nenhum `.bat`, `.reg` ou comando do sistema é executado ainda;
- HWID real e auto-update serão adicionados em etapas separadas.

## Requisitos

O build precisa de Rust, Cargo e os pré-requisitos do Tauri no ambiente. A compilação final do instalador Windows deve ser feita em Windows ou em um ambiente de build Windows configurado.
