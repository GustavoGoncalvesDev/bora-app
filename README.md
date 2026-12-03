# bora. — convites de encontro interativos

Um app 100% client-side para criar e enviar convites de encontro pelo WhatsApp. O convidado recebe uma tela com a data, o horário e o plano — e o botão **“Não”** simplesmente foge.

## ✨ O que tem

- **Criador de convite** com nome, data, horário, WhatsApp com máscara brasileira e local opcional.
- **Data e horário no padrão brasileiro**: campo com máscara `DD/MM/AAAA`, calendário em português (domingo primeiro) e horário em 24h — independente do idioma do navegador.
- **Validação inline** de campos obrigatórios, datas passadas e telefone incompleto.
- **Link gerado na hora**, com copiar (feedback de 2s), testar em nova aba e envio direto pelo WhatsApp (Web Share API no mobile, `wa.me` no desktop).
- **Tela do convidado** com saudação personalizada, data/hora em destaque e badge do plano.
- **Botão “Não” que foge** no `onPointerDown` (toque e mouse), com posições aleatórias sempre dentro da viewport, longe do botão “Sim”, textos cíclicos e o botão “Sim” crescendo a cada tentativa.
- **Tela de combinado** após o “Sim”, com o botão **“Abrir WhatsApp agora”**: nada abre sozinho e a mensagem já vai pronta.
- **Fallback amigável** para links inválidos, sem tela quebrada.
- **Persistência na URL** em Base64 URL-safe com UTF-8 — acentos e emojis funcionam.
- **Sem backend, banco de dados ou login.** Nada é salvo em servidor.

## 🧱 Stack

- React 19 + TypeScript (strict)
- Vite + Tailwind CSS v4
- Lucide React

## 🚀 Rodando localmente

```bash
npm install
npm run dev
```

Abra o endereço indicado pelo Vite. Para testar o convite, preencha o formulário, clique em **Gerar meu convite** e depois em **Testar convite**.

```bash
npm run build    # build de produção em dist/
npm run preview  # prévia do build
npm run lint     # oxlint
```

## 🔗 Como o link funciona

Os dados são serializados em JSON, codificados em UTF-8 e convertidos para Base64 URL-safe:

```
https://seu-dominio.com/?d=eyJ2IjoxLCJndWVzdE5hbWUiOiJNYXJpbmEiLC...
```

- Sem `?d=` → tela de criação.
- Com `?d=` válido → tela do convite.
- Com `?d=` inválido → fallback com botão para criar um novo convite.

A URL usa `window.location.pathname`, então o app funciona também em subdiretórios (ex.: GitHub Pages). A decodificação valida formato de data, horário e telefone antes de renderizar.

## 📁 Estrutura

```
src/
├── App.tsx                  # decide entre criador, convite e fallback
├── components/
│   ├── AmbientBackground.tsx
│   ├── Brand.tsx
│   ├── DateFieldBR.tsx      # campo DD/MM/AAAA + calendário em português
│   ├── InviteCreator.tsx
│   ├── InviteViewer.tsx
│   ├── InvalidInvite.tsx
│   └── inputStyles.ts       # estilos compartilhados dos inputs
├── utils/
│   ├── formatters.ts        # datas, máscara, WhatsApp, mensagem de aceite
│   └── urlEncoding.ts       # encode/decode Base64 URL-safe
└── types.ts
```

## 🇧🇷 Formatação brasileira

- **Data na tela:** sempre `DD/MM/AAAA` (ex.: `24/12/2026`) e, por extenso, `quinta-feira, 24 de dezembro de 2026`.
- **Calendário:** meses, dias da semana e rótulos acessíveis em português; semana começa no domingo. Datas passadas ficam desabilitadas.
- **Horário:** 24h, sem AM/PM.
- **Telefone:** máscara `(DD) 98765-4321` e links `wa.me` com o prefixo `55`.
- **No link:** a data continua armazenada em ISO (`YYYY-MM-DD`) apenas internamente, para não depender de fuso nem de locale na decodificação.

## 💡 Detalhes de implementação

- O botão “Não” é renderizado em um **portal para o `document.body`** quando foge. Isso evita que `backdrop-filter`/`transform` do card criem um novo bloco de contenção e quebrem o `position: fixed`.
- Cada coordenada é calculada com a largura/altura reais do botão e 24px de margem: `Math.random() * (viewport - tamanho - 48) + 24`.
- O “Sim” troca para a tela de combinado e **não abre o WhatsApp automaticamente**. A pessoa toca em “Abrir WhatsApp agora” quando quiser.
- O “Não” é posicionado com amostragem que **bloqueia o retângulo do “Sim”** (com folga) e tem uma varredura de segurança como fallback, então nunca cai em cima do botão de aceite.
- `prefers-reduced-motion` é respeitado.
- Contraste dos textos e CTAs foi validado com Lighthouse (acessibilidade 100 nas telas principais).
