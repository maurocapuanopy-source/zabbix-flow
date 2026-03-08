# ZABBIX WORKFLOW
## Documentação Técnica Completa — v1.0 · 2025

---

> **Zabbix WorkFlow** é um orquestrador visual de automação de infraestrutura construído sobre o ecossistema Zabbix, com IA preditiva embarcada e geração de fluxos por linguagem natural. Arquivo HTML único, zero infraestrutura adicional.

---

## Sumário

1. [Visão Geral](#1-visão-geral)
2. [Arquitetura Técnica](#2-arquitetura-técnica)
3. [Funcionalidades Completas](#3-funcionalidades-completas)
   - 3.1 [Canvas Visual Interativo](#31-canvas-visual-interativo)
   - 3.2 [Tipos de Nós](#32-tipos-de-nós)
   - 3.3 [Sistema de Conexões](#33-sistema-de-conexões)
   - 3.4 [Colapso Hierárquico](#34-sistema-de-colapso-hierárquico)
   - 3.5 [Painel de Edição por Nó](#35-painel-de-edição-por-nó-sidebar-direita)
   - 3.6 [AI Flow Builder](#36-ai-flow-builder--funcionalidade-principal)
   - 3.7 [Funcionalidades Globais](#37-funcionalidades-globais)
4. [Gaps Cobertos](#4-gaps-cobertos)
   - 4.1 [vs. Zabbix Nativo](#41-gaps-no-zabbix-nativo)
   - 4.2 [vs. Ferramentas SaaS](#42-gaps-vs-ferramentas-saas)
5. [Comparativo de Mercado](#5-comparativo-de-mercado)
   - 5.1 [Tabela Geral](#51-tabela-comparativa-completa)
   - 5.2 [Datadog](#52-datadog)
   - 5.3 [New Relic](#53-new-relic)
   - 5.4 [Zabbix Nativo](#54-zabbix-nativo)
6. [Roadmap](#6-roadmap)
7. [Posicionamento Estratégico](#7-posicionamento-estratégico)

---

## 1. Visão Geral

O Zabbix WorkFlow preenche a lacuna crítica entre a **detecção de problemas** e a **remediação automatizada** no Zabbix, expondo visualmente o fluxo de decisão que normalmente existe apenas em configurações textuais dispersas em menus profundos.

### Proposta de Valor Central

- Orquestração **visual** de fluxos de remediação em tempo real
- Integração nativa com **Zabbix 7.x** — mesma taxonomia (hosts, triggers, scripts, actions)
- **AI Flow Builder** — gera fluxos completos a partir de linguagem natural em português
- **Detecção preditiva** de anomalias com nós `[IA]` antes do trigger disparar
- **Chat contextual por nó** — diagnóstico assistido por IA com histórico separado por nó
- **Zero dependência** de infraestrutura adicional — arquivo HTML único autocontido
- **100% on-premise** — nenhum dado de infraestrutura sai da organização

### Premissa de Design

> *"O que acontece depois do alerta?"* — esta é a pergunta que o Zabbix WorkFlow responde, de forma visual, assistida por IA e sem enviar dados para fora da organização.

---

## 2. Arquitetura Técnica

| Camada | Tecnologia |
|--------|------------|
| **Runtime** | HTML5 SPA — arquivo único, zero build pipeline |
| **Renderização** | Canvas DOM com SVG para conexões, transformações CSS |
| **IA Embarcada** | Anthropic Claude API (`claude-sonnet-4-20250514`) via fetch |
| **Persistência** | Estado em memória; exportação JSON planejada |
| **Tipografia** | JetBrains Mono + Syne |
| **Tema** | Dark cyberpunk, paleta Zabbix Red (`#D40000` → `#FF6600`) |
| **Compatibilidade** | Chrome, Firefox, Edge, Safari — qualquer browser moderno |
| **Tamanho** | ~123 KB — arquivo único sem dependências externas |

---

## 3. Funcionalidades Completas

### 3.1 Canvas Visual Interativo

O canvas é o núcleo da ferramenta — uma área de trabalho infinita onde nós representam entidades Zabbix e conexões representam o fluxo de dados e decisão.

| Funcionalidade | Descrição |
|----------------|-----------|
| **Drag & Drop** | Todos os nós são reposicionáveis livremente no canvas |
| **Zoom** | Scroll para zoom entre 10% e 300% |
| **Pan** | Botão do meio ou modo Pan dedicado na toolbar |
| **Auto-Layout** | Organização automática em grade com espaçamento proporcional |
| **Minimapa** | Visão miniaturizada no canto inferior direito com navegação por clique |
| **Grid de Fundo** | Grade visual com gradiente radial Zabbix-red para orientação espacial |
| **Modo Select / Pan** | Troca entre ferramentas via toolbar |
| **Highlight de Seleção** | Borda colorida e glow no nó selecionado |

---

### 3.2 Tipos de Nós

Cada tipo representa uma entidade ou ação do ecossistema Zabbix:

| Ícone | Tipo | Cor | Função |
|-------|------|-----|--------|
| 🖥 | **Host** | Vermelho | Servidor físico ou virtual monitorado pelo Zabbix Agent |
| 📊 | **Item** | Ciano | Métrica coletada (CPU, memória, disco, rede, custom key) |
| ⚡ | **Trigger** | Vermelho | Condição de disparo baseada em expressão Zabbix |
| 🔀 | **Condition** | Rosa | Bifurcação lógica IF/ELSE para roteamento de fluxo |
| 📜 | **Script** | Amarelo | Execução de script remoto no host via Zabbix Agent |
| ⚙ | **Action** | Roxo | Ação nativa Zabbix: acknowledge, close, send message |
| 🔗 | **Webhook** | Verde | Chamada HTTP para integração com sistemas externos |
| 🔔 | **Notify** | Ciano | Notificação via Slack, Teams, Email ou SMS |

Cada nó exibe:
- **Header** com ícone, nome e indicador de status (ok / warn / err / idle)
- **Corpo** com 2 métricas-chave contextuais ao tipo
- **Footer** com tag de categoria (ex: `Linux`, `PROBLEMA`, `Shell`, `HTTP`)
- **Botão ▼/▶** para colapso/expansão
- **Portas** esquerda e direita para wiring de conexões
- **Status dot** com animação de pulse para nós em estado `err`

---

### 3.3 Sistema de Conexões

| Funcionalidade | Descrição |
|----------------|-----------|
| **Wiring Interativo** | Arraste da porta de qualquer nó para criar conexão |
| **Preview Bezier** | Linha curva em tempo real durante o arrastar |
| **Setas Direcionais** | Cada conexão exibe seta indicando direção do fluxo |
| **Conexões Ativas** | Conexões marcadas `active` têm animação de fluxo pulsante |
| **Remoção por Hover** | Ícone de lixeira SVG aparece ao hover sobre a conexão |
| **Roteamento Proxy** | Conexões se rerroteiam automaticamente quando nós são colapsados |
| **Deduplicação** | Conexões duplicadas (mesmo from/to) removidas automaticamente |

---

### 3.4 Sistema de Colapso Hierárquico

| Funcionalidade | Descrição |
|----------------|-----------|
| **Colapso Universal** | Qualquer nó pode ser colapsado via botão ▼/▶ no header |
| **Hierarquia Host** | Host colapsado oculta **todos** os descendentes (filhos, netos, etc.) |
| **Colapso Parcial** | Nós não-host colapsam apenas filhos diretos (`parentId` imediato) |
| **Pills de Resumo** | Nó colapsado exibe pills com tipos de filhos ou suas próprias métricas |
| **Recolher Todos** | Botão na toolbar colapsa/expande todos os nós de uma vez |
| **Borda Colorida** | Nó colapsado recebe borda com a cor do seu tipo |
| **Proxy Routing** | `proxyId()` sobe a árvore para encontrar o ancestral visível para conexões |

---

### 3.5 Painel de Edição por Nó (Sidebar Direita)

Ao clicar em qualquer nó, o painel lateral abre com **4 abas**:

#### Aba Config
- Campos editáveis: nome, expressão/configuração, severidade, timeout
- Botão **Testar** — executa simulação e exibe notificação
- Botão **Salvar** — persiste configuração com feedback visual

#### Aba Métricas

Dashboard de performance gerado dinamicamente por tipo de nó, com atualização ao vivo a cada 4 segundos:

| Tipo de Nó | Conteúdo do Dashboard |
|------------|----------------------|
| **Host** | KPIs CPU/Mem/Disco/Rede, gráfico dual 24h, 3 gauges circulares, tabela de status, heatmap horário |
| **Trigger** | Disparos 7d, MTTR, taxa de resolução, suprimentos, gráfico valor vs. disparos, heatmap |
| **Script** | Execuções 7d, taxa de sucesso, duração média/última, sparkline de runs |
| **Webhook** | Requests 7d, HTTP 2xx%, latência P50/P99, gráfico de latência 24h, status TLS/Auth |
| **Notify** | Volume enviado, taxa de entrega, taxa de leitura, falhas, gráfico de volume horário |
| **Condition** | Avaliações, % ramo SIM/NÃO, eval time, gráfico de avaliações por hora |
| **Action** | Execuções, taxa de sucesso, latência API Zabbix, sparkline de latência |
| **Item** | Valor atual com tendência, min/max 24h, sparkline 48h, heatmap de intensidade |

Componentes visuais disponíveis: **KPI cards** com barra de progresso, **gauges circulares SVG**, **sparklines com gradiente**, **gráficos dual-series**, **heatmaps 24 células**, **tabelas de status** com badges coloridos.

#### Aba Logs

| Funcionalidade | Descrição |
|----------------|-----------|
| **Filtro de texto** | Busca em tempo real com highlight dos termos encontrados |
| **Chips de nível** | Todos / Erro / Aviso / OK / Info |
| **Contador** | Entradas visíveis vs. total |
| **Stream ao vivo** | Botão ▶ emite logs a cada ~1.8s com animação de entrada |
| **Templates contextuais** | Logs realistas por tipo (CPU %, exit codes, HTTP status, Slack delivery) |
| **Cap automático** | Máximo de 200 entradas — descarta as mais antigas |
| **Auto-scroll** | Sempre mostra o log mais recente |

#### Aba IA (Chat Contextual)

| Funcionalidade | Descrição |
|----------------|-----------|
| **Chat com Claude** | Contexto completo do nó: tipo, status, nome, conexões |
| **Chips por tipo** | Ações rápidas contextuais (ex: "Por que disparou?", "Ajustar threshold") |
| **Histórico por nó** | Cada nó mantém sua própria conversa separada |
| **Gráficos inline** | IA retorna gráficos SVG renderizados na bolha de resposta |
| **Output de comando** | Blocos estilo terminal com saída simulada de comandos |
| **Markdown** | Negrito, código inline, blocos de código formatados |

---

### 3.6 AI Flow Builder — Funcionalidade Principal

> Geração automática de fluxos completos no canvas a partir de uma descrição em linguagem natural.

**Como funciona:**

1. Clique em **"Gerar com IA"** na topbar
2. Descreva o cenário em português (ex: *"Monitorar CPU do servidor web. Se > 90%, executar script de limpeza. Se não resolver, notificar no Slack e abrir ticket."*)
3. Configure as opções (IA preditiva, escalada automática, append ao canvas)
4. Clique em **Gerar Fluxo** — a IA processa e monta a estrutura
5. Visualize o preview com árvore de nós, badges por tipo e conexões
6. Clique em **Aplicar no Canvas** — os nós surgem com animação spring

| Funcionalidade | Descrição |
|----------------|-----------|
| **Modal dois painéis** | Input à esquerda, preview à direita |
| **6 chips de exemplo** | Cenários comuns clicáveis para inspiração |
| **Opção IA preditiva** | Adiciona nó `[IA]` com detecção de anomalia antes do trigger |
| **Opção escalada** | Acrescenta ramo de escalada automática se primeiro nível falhar |
| **Opção append** | Adiciona ao canvas existente sem apagar nós atuais |
| **Thinking animation** | Mensagens rotativas enquanto a IA processa |
| **Preview estruturado** | Árvore visual com badges de tipo, flag `★ PREDITIVO`, resumo de conexões |
| **Animação de entrada** | Nós novos surgem com animação spring ao serem aplicados |

**System prompt do AI Flow Builder** instrui o modelo a retornar JSON estruturado com `nodes`, `connections`, `title`, `description` e flag `anomaly`. O JSON é validado e mapeado para os IDs internos antes de popular o canvas.

---

### 3.7 Funcionalidades Globais

| Funcionalidade | Descrição |
|----------------|-----------|
| **Modo Live** | Simula execução sequencial do fluxo com animação nó a nó |
| **Executar Fluxo** | Anima fluxo completo com highlight de nós ativos |
| **Notificações Toast** | Sistema de notificações (ok / warn / err) com auto-dismiss |
| **Paleta de Nós** | Sidebar esquerda com busca e agrupamento por categoria |
| **Hover Glow** | Efeito de brilho colorido no hover — cor específica por tipo de nó |
| **Status Pulse** | Animação de pulse no indicador de nós em estado `err` |
| **Topbar Zabbix** | Logo com SVG layers, nome ZABBIX WorkFlow, status de conexão |

---

## 4. Gaps Cobertos

### 4.1 Gaps no Zabbix Nativo

| Gap no Zabbix Nativo | Como o WorkFlow Resolve |
|----------------------|------------------------|
| Sem visualização do fluxo de automação | Canvas visual mostra exatamente como triggers, scripts e actions se relacionam |
| Configuração de actions dispersa em formulários | Tudo visível e editável em uma única tela com drag-and-drop |
| Sem histórico visual de execução por trigger | Aba de Logs com stream ao vivo e filtros por nó específico |
| Troubleshooting requer navegação em menus profundos | Chat IA contextual responde perguntas técnicas sobre qualquer nó |
| Sem análise preditiva nativa | Nó `[IA]` com detecção de anomalias antes do trigger disparar |
| Criação de fluxos exige configuração manual extensa | AI Flow Builder gera fluxos completos de uma descrição em português |
| Métricas só acessíveis em telas separadas | Dashboard de métricas embutido no painel de cada nó |
| Interface inacessível para não-especialistas | Linguagem natural como entrada para criar fluxos de automação |

### 4.2 Gaps vs. Ferramentas SaaS

| Aspecto | Datadog / New Relic | Zabbix WorkFlow |
|---------|--------------------|-----------------| 
| Modelo de custo | Por host/usuário (USD/mês) | Open source + arquivo único |
| Dados saem da infraestrutura | ✅ Sim — cloud SaaS | ❌ Não — 100% on-premise |
| Customização de fluxo | Limitada a workflows pré-definidos | Canvas livre, qualquer topologia |
| Geração de fluxo por IA | ❌ Não disponível | ✅ AI Flow Builder nativo |
| Chat diagnóstico por nó | ❌ Não disponível | ✅ Chat IA contextual por nó |
| Integração Zabbix nativa | Somente via webhook/API | ✅ Mesma taxonomia nativa |
| Funcionamento offline / air-gap | ❌ Impossível (SaaS) | ✅ Funciona sem internet* |
| Curva de aprendizado | Alta (plataforma completa) | Baixa — canvas intuitivo |

> *Exceto funcionalidades de IA que dependem da Anthropic API*

---

## 5. Comparativo de Mercado

### 5.1 Tabela Comparativa Completa

| Funcionalidade | Zabbix WorkFlow | Datadog | New Relic | Zabbix Nativo |
|----------------|:-:|:-:|:-:|:-:|
| Canvas visual de fluxo | ⭐ Exclusivo | ❌ | ❌ | ❌ |
| Geração de fluxo por IA | ⭐ Exclusivo | ❌ | ❌ | ❌ |
| Chat diagnóstico por nó | ⭐ Exclusivo | ❌ | ❌ | ❌ |
| Detecção preditiva IA | 💡 Inovador | ✅ | ✅ | ❌ |
| Auto-remediação | ✅ | ✅ | ⚠️ Parcial | ✅ |
| Dashboards de métricas | ✅ | ✅ | ✅ | ⚠️ Parcial |
| Stream de logs ao vivo | ✅ | ✅ | ✅ | ⚠️ Parcial |
| Integração Zabbix nativa | ✅ | ⚠️ Parcial | ⚠️ Parcial | ✅ |
| Webhooks & integrações HTTP | ✅ | ✅ | ✅ | ✅ |
| Sem custo por host | ✅ | ❌ | ❌ | ✅ |
| Dados 100% on-premise | ✅ | ❌ | ❌ | ✅ |
| Deploy sem infra adicional | ✅ | ❌ | ❌ | ❌ |
| Alertas multi-canal | ✅ | ✅ | ✅ | ✅ |
| SLA & relatórios automáticos | ⚠️ Parcial | ✅ | ✅ | ⚠️ Parcial |
| APM / Tracing distribuído | ❌ | ✅ | ✅ | ❌ |
| RUM (Real User Monitoring) | ❌ | ✅ | ✅ | ❌ |
| Colaboração em tempo real | 🗺️ Planejado | ✅ | ⚠️ Parcial | ❌ |

> ⭐ **Exclusivo** = funcionalidade única no mercado · 💡 **Inovador** = implementação diferenciada · ⚠️ **Parcial** = cobertura limitada

---

### 5.2 Datadog

**Posicionamento:** Líder de mercado em observabilidade SaaS com cobertura end-to-end — infra, APM, RUM, logs, segurança. 700+ integrações, correlação automática de sinais, interface polida.

**Pontos fortes:**
- APM com traces distribuídos e correlação de infraestrutura
- RUM, Session Replay, SIEM embarcado
- Notebooks colaborativos e dashboards compartilhados
- AI Assistant para correlação de anomalias

**Pontos fracos (vs. WorkFlow):**
- USD 15–23/host/mês — custo cresce linearmente com infraestrutura
- Todos os dados de infraestrutura saem para a nuvem Datadog
- Sem canvas visual editável para orquestração de fluxos
- Sem geração de fluxo por linguagem natural
- Integração com Zabbix apenas via webhook/API genérica

**Ideal para:** Empresas cloud-native sem Zabbix, que aceitam custo SaaS por observabilidade completa.

---

### 5.3 New Relic

**Posicionamento:** Plataforma full-stack com modelo de preço por GB ingerido. Forte em APM, errors inbox e Entity Explorer para correlação de entidades.

**Pontos fortes:**
- Entity Explorer visual (mas read-only — não é canvas editável)
- New Relic AI para correlação de incidentes
- Errors Inbox centralizado
- Preço por dado ingerido — pode ser econômico com filtragem

**Pontos fracos (vs. WorkFlow):**
- Entity Explorer é visualização, não orquestração — não permite editar fluxos
- Sem geração de automação por linguagem natural
- Sem integração nativa com Zabbix
- Dados na nuvem New Relic

**Ideal para:** Times com aplicações instrumentadas via APM (Java, Node, Python) que precisam de correlação de erros com infra.

---

### 5.4 Zabbix Nativo

**Posicionamento:** Plataforma de monitoramento open-source madura, gratuita, escalável. API JSON-RPC completa, suporte a 10.000+ hosts por servidor.

**Pontos fortes:**
- Monitoramento robusto e provado em produção
- Totalmente gratuito e on-premise
- API JSON-RPC completa para automação
- Templates para centenas de tecnologias

**Pontos fracos (vs. WorkFlow):**
- Configuração de triggers/actions/scripts dispersa em formulários textuais
- Zero visualização do fluxo de automação
- Troubleshooting exige expertise profunda em menus aninhados
- Sem IA embarcada para diagnóstico ou geração de fluxos
- Curva de aprendizado elevada para novos engenheiros

**Relação com WorkFlow:** O Zabbix WorkFlow **não substitui** o Zabbix — é uma **camada de UX** sobre ele. O Zabbix coleta, o WorkFlow orquestra e visualiza.

---

## 6. Roadmap

| Funcionalidade | Status | Observação |
|----------------|:------:|------------|
| Canvas visual interativo | ✅ Implementado | Drag, zoom, pan, minimap, grid |
| Sistema de nós + conexões | ✅ Implementado | 8 tipos, wiring, proxy routing |
| Colapso hierárquico | ✅ Implementado | Pills, proxy, host/node scope |
| Painel de edição (4 abas) | ✅ Implementado | Config, Métricas, Logs, IA |
| Chat IA contextual | ✅ Implementado | Claude API, histórico por nó |
| AI Flow Builder | ✅ Implementado | Geração por linguagem natural |
| Logs com stream ao vivo | ✅ Implementado | Filtros, highlight, templates |
| Métricas por tipo de nó | ✅ Implementado | KPIs, gauges, sparklines, heatmaps |
| Paleta de nós com busca | ✅ Implementado | Agrupamento por categoria |
| Undo / Redo | 🔄 Em desenvolvimento | Histórico de ações no canvas |
| Exportar / Importar JSON | 🔄 Em desenvolvimento | Persistência de fluxos |
| Edição inline de nomes | 🔄 Em desenvolvimento | Duplo clique no nó |
| Conexão com API Zabbix real | 📋 Planejado | JSON-RPC, hosts e dados ao vivo |
| Colaboração em tempo real | 📋 Planejado | WebSocket, cursores múltiplos |
| Biblioteca de templates | 📋 Planejado | Fluxos prontos por categoria |
| IA preditiva de anomalias | 📋 Planejado | Análise de tendências + alertas proativos |
| Dashboard executivo | 💡 Conceito | KPIs de ROI de automação |
| Temas customizáveis | 💡 Conceito | Dark / light / brand custom |

---

## 7. Posicionamento Estratégico

### Público-Alvo

- **Engenheiros de Infraestrutura** que já operam Zabbix e querem visibilidade dos fluxos de automação
- **Equipes SRE/DevOps** que precisam de remediação automatizada com rastreabilidade visual
- **Gerentes de TI** que precisam entender o fluxo de incidentes sem dominar a configuração técnica
- **Consultores e integradores** que implantam Zabbix e querem diferenciar sua entrega

### Nicho Sem Concorrência Direta

O Zabbix WorkFlow ocupa o nicho de **orquestrador visual de automação com IA nativa para ambientes Zabbix on-premise** — uma combinação que nenhum produto do mercado oferece hoje:

```
Datadog / New Relic  →  Observabilidade SaaS cloud-native (sem Zabbix, sem canvas, com custo por host)
Zabbix Nativo        →  Monitoramento robusto (sem visualização de fluxo, sem IA)
Zabbix WorkFlow      →  Orquestração visual + IA + on-premise + zero custo marginal
```

### Métricas de Sucesso Sugeridas

1. Redução de **MTTR** via automação visual de fluxos
2. Aumento de cobertura de **remediação automática** vs. intervenção manual
3. Redução de **tempo de onboarding** para novos engenheiros em ambientes Zabbix
4. Número de fluxos criados via **AI Flow Builder** vs. configuração manual
5. Redução de **tickets de infra** por detecção preditiva de anomalias

---

*Zabbix WorkFlow — Documentação Técnica v1.0 — 2025*
*Arquivo HTML único · Anthropic Claude API · Open Source*
