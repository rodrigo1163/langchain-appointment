# Sistema de Agendamento Médico com IA

Assistente conversacional para **agendar** e **cancelar consultas médicas**, construído com **LangGraph**, **LangChain** e **Fastify**. O usuário envia uma mensagem em linguagem natural e o sistema identifica a intenção, executa a ação correspondente e responde de forma amigável.

## Objetivos

Este projeto demonstra:

- **Roteamento por intenção**: classificação da mensagem do usuário com saída estruturada (Zod)
- **Grafos de estado (LangGraph)**: fluxo com nós especializados e arestas condicionais
- **Separação de responsabilidades**: IA para entender linguagem natural; código determinístico para regras de negócio
- **Respostas humanizadas**: geração de mensagens contextuais após cada ação
- **Testes E2E**: integração real com a API OpenRouter

## Funcionalidades

- Agendamento de consultas com profissionais cadastrados
- Cancelamento de consultas existentes
- Extração automática de nome do paciente, médico, data/hora e motivo da consulta
- Validação de disponibilidade de horários
- Respostas em português, com tom de recepcionista médica
- API HTTP simples via endpoint `POST /chat`

## Profissionais disponíveis

| ID | Nome | Especialidade |
|----|------|---------------|
| 1 | Dr. Alicio da Silva | Cardiologia |
| 2 | Dra. Ana Pereira | Dermatologia |
| 3 | Dra. Carol Gomes | Neurologia |

## Arquitetura

### Fluxo do LangGraph

```
START → identifyIntent → schedule  → message → END
                      ↘ cancel   ↗
                      ↘ message (intenção desconhecida ou erro)
```

1. **identifyIntent** — A IA analisa a mensagem, classifica a intenção (`schedule`, `cancel` ou `unknown`) e extrai os dados relevantes.
2. **schedule** ou **cancel** — Executa a ação de negócio (agendar ou cancelar), com validação via Zod.
3. **message** — A IA gera uma resposta amigável com base no resultado da ação.

### Estrutura do projeto

```
src/
├── index.ts                        # Ponto de entrada — inicia o servidor na porta 3000
├── server.ts                       # API Fastify com endpoint POST /chat
├── config.ts                       # Configuração do modelo OpenRouter
├── graph/
│   ├── graph.ts                    # Definição do StateGraph e estado tipado
│   ├── factory.ts                  # Fábrica que monta o grafo com dependências
│   └── nodes/
│       ├── identifyIntentNode.ts   # Classificação de intenção via LLM
│       ├── schedulerNode.ts        # Agendamento de consultas
│       ├── cancellerNode.ts        # Cancelamento de consultas
│       └── messageGeneratorNode.ts # Geração de resposta ao usuário
├── services/
│   ├── appointmentService.ts       # Regras de negócio e dados em memória
│   └── openRouterServices.ts       # Cliente LLM via OpenRouter
└── prompts/
    └── v1/
        ├── identifyIntent.ts       # Prompt e schema de classificação
        └── messageGenerator.ts     # Prompt e schema de resposta

tests/
└── router.e2e.test.ts              # Testes de integração E2E
```

## Pré-requisitos

- [Node.js](https://nodejs.org/) >= 24.10.0
- Chave de API do [OpenRouter](https://openrouter.ai/)

## Instalação

```bash
npm install
```

## Configuração

Copie o arquivo de exemplo e preencha suas credenciais:

```bash
cp .env.example .env
```

Variáveis de ambiente:

```env
OPENROUTER_API_KEY=sua_chave_aqui

# Opcional — rastreamento com LangSmith
LANGSMITH_API_KEY=sua_chave_langsmith
LANGCHAIN_TRACING_V2=true
LANGCHAIN_PROJECT=03-medical-appointment
```

O modelo padrão está definido em `src/config.ts` (`nex-agi/nex-n2-pro:free`). Você pode alterar a lista de modelos conforme necessário.

## Uso

### Iniciar o servidor

```bash
npm start
```

Para desenvolvimento com hot-reload:

```bash
npm run dev
```

O servidor sobe em `http://localhost:3000`.

### Enviar uma mensagem

```bash
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "Olá, sou Maria Santos e quero agendar uma consulta com Dr. Alicio da Silva para amanhã às 16h para um check-up"}'
```

**Agendar consulta:**

```bash
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "Sou João Silva e quero marcar consulta com Dra. Ana Pereira amanhã às 14h por causa de uma erupção cutânea"}'
```

**Cancelar consulta:**

```bash
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "Cancele minha consulta com Dr. Alicio da Silva de hoje às 11h, me chamo Joao da Silva"}'
```

A resposta retorna o estado completo do grafo, incluindo `intent`, `actionSuccess` e a mensagem gerada em `messages`.

### LangGraph Studio (opcional)

Para visualizar e depurar o grafo no LangGraph Studio:

```bash
npm run langgraph:serve
```

## Testes

```bash
# Todos os testes
npm test

# Apenas testes E2E
npm run test:e2e

# Modo watch
npm run test:dev
```

Os testes E2E fazem chamadas reais à API OpenRouter e validam fluxos de agendamento e cancelamento.

## Como funciona

### Identificação de intenção

O nó `identifyIntent` envia a mensagem do usuário para o LLM com um prompt estruturado em JSON. O modelo retorna um objeto validado pelo schema Zod:

- `intent`: `schedule`, `cancel` ou `unknown`
- `professionalId`, `professionalName`, `datetime`, `patientName`, `reason` (quando presentes na mensagem)

Datas relativas como "hoje" e "amanhã" são convertidas para ISO com base na data atual.

### Ações de negócio

Os nós `schedule` e `cancel` validam os campos obrigatórios (`professionalId`, `datetime`, `patientName`) e delegam ao `AppointmentService`, que:

- Verifica disponibilidade antes de agendar
- Impede agendamento em horários já ocupados
- Localiza e remove consultas existentes no cancelamento

Os dados são mantidos **em memória** (sem banco de dados), adequado para fins didáticos e demonstração.

### Geração de mensagem

O nó `message` monta um cenário (`schedule_success`, `cancel_error`, `unknown`, etc.) e pede ao LLM uma resposta empática em português, personalizada com os detalhes da consulta ou do erro.

## Conceitos demonstrados

| Conceito | Onde aparece |
|----------|--------------|
| Saída estruturada (Zod) | `identifyIntent`, `messageGenerator` |
| Arestas condicionais | Roteamento por `intent` em `graph.ts` |
| Injeção de dependências | Nós recebem `OpenRouterService` e `AppointmentService` |
| Estado imutável | Cada nó retorna atualizações parciais do estado |
| Prompts versionados | Pasta `prompts/v1/` |

## Licença

MIT
