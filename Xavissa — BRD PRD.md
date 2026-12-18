# Xavissa — BRD/PRD

Dec 7, 2026 · @Vania

## 1. Resumo executivo e visão

O Xavissa é uma plataforma de ponto de venda (POS) offline-first para o comércio moçambicano: continua a vender sem internet e sincroniza sozinha quando a ligação volta. Um único núcleo serve mercearias, boutiques, farmácias, restaurantes e bares, através de módulos que se ativam ao escolher o tipo de negócio na configuração.

O produto é um ecossistema num monorepo: POS desktop (com instalador próprio), POS web (PWA), POS mobile, app para os donos acompanharem as lojas, admin global do projeto e e-commerce com uma vitrine por loja. A prioridade inicial é o **POS desktop** e o **admin**.

**Visão:** ser o sistema de vendas que um comerciante moçambicano consegue instalar num dia, que nunca pára por falta de internet ou de energia e que mostra ao dono, sem esforço, onde está o dinheiro e onde se perde (stock, validades, devoluções, quebras).

**Proposta de valor**

- Vende sempre, mesmo offline, com várias caixas na mesma sucursal.
- Um só produto para vários tipos de negócio, sem aplicações separadas.
- Controlo real de perdas, deterioração, devoluções e prazos de validade.
- Licenciamento flexível, de mensal a vitalício, por loja e por pacote.
- Rede de agentes (técnicos próprios, revendedores, parceiros) que instalam e configuram, com comissões.

## 2. Contexto, problema e oportunidade

O comércio moçambicano trabalha com ligação à internet instável, cortes de energia e equipamento variado. Muitos negócios usam caderno, folhas de cálculo ou POS genéricos que exigem internet permanente, não tratam validades nem perdas e não se adaptam ao tipo de negócio.

**Problemas que o Xavissa resolve**

- Vendas paradas quando falha a internet ou a energia.
- Falta de controlo de stock: roubo, quebras, produtos fora de prazo, devoluções não registadas.
- Sistemas rígidos: o que serve uma mercearia não serve uma farmácia ou um restaurante.
- Dono sem visibilidade: precisa de estar na loja para saber como o negócio está.
- Dificuldade de instalação e suporte local (impressoras, leitores, balanças).

**Oportunidade**

- Mercado inicial: **Moçambique**, com meticais (MZN) como moeda padrão e suporte a outras moedas.
- Meios de pagamento locais: dinheiro, TPA, M-Pesa, e-Mola, mKesh e crédito (fiado).
- Português como língua por defeito, com i18n desde o início para crescer para outros mercados.
- Modelo de licenças e rede de agentes locais como canal de distribuição e suporte.

## 3. Objetivos de negócio e métricas de sucesso

Os objetivos abaixo ainda não têm metas numéricas; as metas devem ser fixadas pelo dono do produto antes do arranque da R1.

| Objetivo | Como se mede | Meta |
| --- | --- | --- |
| Fiabilidade offline | Vendas concluídas sem internet / total de vendas offline | A definir |
| Rapidez de venda | Tempo médio para registar uma venda de 5 artigos | A definir |
| Adoção | Lojas ativas por mês e por tipo de negócio | A definir |
| Instalação simples | Tempo desde a instalação até à primeira venda | A definir |
| Retenção | Lojas que renovam a licença no fim do período | A definir |
| Integridade de dados | Conflitos de sincronização que exigem intervenção manual | Zero conflitos de stock negativo não tratados |
| Rede de agentes | Instalações feitas por agentes e comissões geradas | A definir |

## 4. Âmbito, stakeholders e personas

**Dentro do âmbito**

- Núcleo POS: vendas, caixa, stock, compras, clientes, relatórios, perdas, devoluções, validades.
- Módulos de negócio: mercearia/retalho, boutique, farmácia, restaurante/bar.
- Apps: POS desktop, POS web (PWA), POS mobile, app dos donos, admin global, e-commerce.
- Offline-first com hub local por sucursal e sincronização automática com a cloud.
- Periféricos: impressora térmica USB, leitor de código de barras, gaveta de caixa, balança por código de barras.
- Licenciamento por loja com pacotes, agentes e comissões.
- i18n (português por defeito) e multi-moeda (MZN por defeito).

**Fora do âmbito no MVP**

- Integração direta com a Autoridade Tributária (AT): requisitos ainda desconhecidos, prevista para o futuro.
- Integração direta com carteiras móveis (M-Pesa, e-Mola, mKesh): no MVP regista-se o método e a referência manualmente.
- Protocolos de balança proprietários (só código de barras com peso/preço embutido).
- Contabilidade completa e folha de salários.

**Personas**

| Persona | Necessidade principal | Aplicação |
| --- | --- | --- |
| Caixa / vendedor | Vender depressa, sem erros, mesmo offline | POS |
| Gerente de sucursal | Controlar caixa, stock, equipa e fecho do dia | POS, app dos donos |
| Responsável de stock / armazém | Receber, contar, transferir, registar perdas e validades | POS desktop |
| Dono da loja | Ver vendas, lucro e perdas à distância | App dos donos |
| Agente / técnico | Instalar, configurar, dar suporte e receber comissão | Admin, configuração |
| Equipa Xavissa (admin) | Gerir lojas, licenças, agentes, comissões e suporte | Admin global |
| Cliente final | Comprar online numa loja | E-commerce |

## 5. Modelo de negócio: licenças, pacotes, agentes e comissões

A licença é cobrada **por loja**, com pacotes que definem o que a loja pode usar. Os preços não estão definidos neste documento; ficam para decisão comercial.

**Tipos de licença**

- Mensal, trimestral e anual (períodos configuráveis no admin).
- Vitalícia, que inclui atualizações.
- Período de teste (trial), configurável.

**Limites de um pacote (todos configuráveis no admin)**

- Número de utilizadores.
- Número de sucursais.
- Número de dispositivos/postos por sucursal.
- Módulos de negócio ativos (mercearia, boutique, farmácia, restaurante/bar).
- E-commerce (ativo ou não) e número de produtos online.
- App dos donos e relatórios avançados.
- Nível de suporte.

**Regras de validade e revalidação**

- A revalidação segue o período pago: ao ativar uma licença mensal, o sistema pede revalidação perto do fim do mês, quando houver internet.
- A licença é um token assinado, verificável offline; as regras de tolerância (dias de graça após expirar) são definidas pelo pacote.
- Fim de licença: o sistema passa para modo só de consulta/exportação; os dados nunca são apagados.

**Agentes**

- Por defeito, técnicos próprios da Xavissa.
- Também revendedores e parceiros, registados no admin, que recebem comissões.
- Na configuração inicial de uma loja é obrigatório identificar o agente responsável (tem de estar registado no admin).
- Comissões: regras configuráveis (por exemplo, percentagem sobre a primeira licença, sobre renovações ou valor fixo por instalação). Os valores são decisão comercial.

## 6. Riscos, dependências e assunções

| Risco / dependência | Impacto | Mitigação |
| --- | --- | --- |
| Requisitos fiscais da AT desconhecidos (certificação de software, numeração, assinatura, SAF-T) | Pode obrigar a refazer a emissão de documentos | Módulo fiscal pluggable, documentos imutáveis, séries por posto; investigar com contabilista ou especialista antes da R1 |
| Âmbito muito largo (4 verticais, 6 apps) para uma só pessoa | Atrasos e qualidade irregular | Núcleo comum sólido, releases curtas, ordem R0 a R5, uso de IA para acelerar |
| Sincronização offline com vários postos | Stock inconsistente, vendas duplicadas | Livro de movimentos, IDs UUIDv7, hub local por sucursal, testes de conflito |
| Compatibilidade de periféricos (impressoras, leitores, gaveta) | Instalações falhadas | Lista de equipamentos homologados, camada de abstração de periféricos, agentes treinados |
| Pirataria e partilha de licenças | Perda de receita | Tokens assinados, ligação ao dispositivo, revalidação periódica |
| Perda de dados no cliente (falha de disco, roubo) | Perda de vendas e stock | Backups locais e na cloud, exportação, cifragem em repouso |
| Dependência de comissões e agentes | Conflitos e suporte desigual | Regras claras no admin, rastreio de instalações, formação |

**Assunções**

- Mercado inicial só em Moçambique; moeda padrão MZN.
- Pagamentos registados manualmente no MVP.
- Balança só por código de barras no MVP.
- Impressoras térmicas ESC/POS por USB.
- Uma única pessoa constrói o produto com ferramentas de IA (por exemplo opencode).
- Decisões de propostas minhas por validar: SQLite como base local, ordem das releases, tipos de licença e comportamento no fim da licença.

## 7. Arquitetura do produto e apps do monorepo

O Xavissa tem seis aplicações num só monorepo, que partilham o mesmo domínio, o mesmo protocolo de sincronização e a mesma camada de periféricos.

&#91;embedded content: arquitetura · sucursal offline + cloud\]

Os postos falam com o hub pela rede local; o hub sincroniza com a API quando há internet. Admin, app dos donos e e-commerce usam sempre a API.

| App | Função | Release |
| --- | --- | --- |
| POS desktop | Posto de venda completo e hub local, com instalador próprio | R1 |
| Admin global | Lojas, licenças, pacotes, agentes, comissões e suporte | R0 e R1 |
| App dos donos | Acompanhamento das lojas à distância | R3 |
| POS web (PWA) | Posto de venda no navegador | R4 |
| POS mobile | Posto de venda no telemóvel, com a câmara como scanner | R4 |
| E-commerce | Vitrine por loja ligada ao stock da loja | R5 |

## 8. Hierarquia, utilizadores, papéis e permissões

A licença e os limites ficam na loja, as vendas acontecem no posto e as permissões dizem o que cada pessoa pode fazer.

&#91;embedded content: hierarquia · conta, loja, sucursal, posto\]

Um dono pode ter várias lojas na mesma conta; cada loja tem o seu pacote, módulo de negócio e catálogo.

**Papéis base (configuráveis por loja)**

| Papel | Pode (por defeito) | Não pode (por defeito) |
| --- | --- | --- |
| Dono | Tudo na loja: pacotes, utilizadores, preços, relatórios, perdas | Alterar a licença (feito no admin) |
| Gerente | Abrir e fechar caixa, aprovar anulações, descontos e ajustes, ver relatórios da sucursal | Gerir outras sucursais ou utilizadores de outro nível |
| Caixa / vendedor | Vender, receber, emitir recibos, registar devoluções simples | Anular vendas, dar descontos acima do limite, alterar preços ou stock |
| Responsável de stock | Receber mercadoria, inventariar, registar perdas e transferências | Vender sem turno de caixa, ver lucro |
| Financeiro | Relatórios, contas a pagar e a receber, exportações | Alterar vendas ou stock |
| Agente | Configurar e dar suporte às lojas que lhe foram atribuídas | Ver dados de outras lojas, apagar dados |

**Regras**

- Permissões por ação, agrupadas em perfis que a loja pode copiar e ajustar.
- Autorização de supervisor (PIN do gerente) para ações sensíveis feitas por um caixa, mesmo offline.
- Limites por papel: desconto máximo, valor máximo de devolução sem aprovação, ajuste máximo de stock.
- Utilizadores ligados a sucursais; um utilizador pode ter papéis diferentes em sucursais diferentes.
- Os limites do pacote (n.º de utilizadores, sucursais e dispositivos) são verificados na criação e na sincronização.

## 9. Núcleo funcional comum a todos os negócios

Estes módulos existem em todas as lojas, qualquer que seja o tipo de negócio.

**Vendas (ponto de venda)**

- Venda por leitura de código de barras, pesquisa por nome/código ou atalhos rápidos.
- Carrinho com quantidades, descontos (por linha e global, com limite por papel), notas e preços por sucursal.
- Vários métodos de pagamento na mesma venda (dinheiro, TPA, M-Pesa, e-Mola, mKesh, crédito/fiado), com troco e referência.
- Venda em espera (parquear e retomar), cancelamento com motivo e permissão.
- Vendas em várias moedas, com MZN como padrão e taxas de câmbio configuráveis.
- Recibo/fatura impressa ou digital; reimpressão controlada.
- Atalhos de teclado e modo de ecrã tátil.

**Caixa e turnos**

- Abertura de caixa com fundo de maneio, sangrias e suprimentos.
- Fecho de caixa com contagem, diferenças registadas e relatório.
- Um turno por operador e por posto, com histórico auditável.

**Catálogo**

- Produtos, categorias, marcas, unidades de medida e conversões.
- Vários códigos de barras por produto e produtos de peso variável.
- Preços por sucursal, promoções e listas de preços por tipo de cliente.
- Combos/kits e produtos com variantes, quando o módulo o exige.

**Stock**

- Stock por sucursal e armazém, calculado a partir de um livro de movimentos.
- Movimentos: compra, venda, devolução, transferência, ajuste, inventário, perda, desperdício, deterioração, consumo interno.
- Lotes e datas de validade como capacidade do núcleo, ativada por produto.
- Alertas de stock mínimo, de lotes a expirar e de stock negativo.
- Inventário (contagem) por sucursal, total ou cíclico, com diferenças aprovadas por um perfil autorizado.

**Perdas, desperdícios e deterioração**

- Registo com motivo obrigatório (expirado, danificado, roubo, quebra, amostra, consumo interno) e responsável.
- Valorização da perda ao custo e relatórios por motivo, produto, sucursal e operador.
- Aprovação por papel autorizado acima de um limite configurável.

**Devoluções e trocas**

- Devolução de cliente com ligação à venda original, motivo e destino do produto (volta ao stock, vai para perdas ou para o fornecedor).
- Nota de crédito e reembolso no método original ou em crédito de loja.
- Devolução a fornecedor com registo do estado.

**Compras e fornecedores**

- Fornecedores, encomendas, receção de mercadoria (com lote e validade) e custos.
- Contas a pagar básicas.

**Clientes e crédito**

- Cadastro de clientes, histórico de compras e pontos/fidelização (opcional).
- Vendas a crédito (fiado) com limite, prazos e cobranças.

**Relatórios**

- Vendas por período, produto, categoria, operador, sucursal e método de pagamento.
- Lucro bruto, stock valorizado, perdas, validades próximas, caixa e devoluções.
- Exportação para Excel/CSV e PDF.

**Auditoria**

- Registo imutável de ações sensíveis (anulações, descontos, ajustes, reimpressões, alterações de preço) com utilizador, posto e hora.

## 10. Módulos por tipo de negócio

Na configuração inicial escolhe-se o tipo de negócio; isso ativa o módulo correspondente (o pacote da licença define quais módulos a loja pode ter). Um módulo acrescenta ecrãs, campos, regras e relatórios ao núcleo, sem o alterar.

| Módulo | Capacidades específicas | Release |
| --- | --- | --- |
| Mercearia / retalho geral | Código de barras, produtos de peso variável (EAN com peso/preço), venda por unidade e a granel, validades e lotes, promoções, stock mínimo, devolução a fornecedor | R1 |
| Boutique | Variantes (tamanho, cor), matriz de stock, etiquetas com código de barras, trocas e vales de loja, coleções/épocas, vendedor por comissão | R1 |
| Farmácia | Lotes e validade obrigatórios, venda por FEFO (primeiro a expirar), receitas e medicamentos controlados com registo do paciente e prescritor, genéricos/substitutos, alerta de interações opcional, devoluções com regras próprias | R2 |
| Restaurante / bar | Mesas e áreas, comandas por mesa, divisão e junção de contas, envio para cozinha/bar (impressão por posto), modificadores e notas, receitas com baixa automática de ingredientes, gorjetas e taxa de serviço, happy hour | R2 |

**Regras transversais dos módulos**

- Um módulo é um conjunto de funcionalidades ativadas por configuração, com dados próprios ligados ao catálogo comum.
- Uma loja pode ter mais do que um módulo se o pacote o permitir (por exemplo, mercearia com bar).
- Os módulos de farmácia e restaurante só se dão por concluídos quando os requisitos legais e operacionais estiverem validados com especialistas do setor (ver decisões em aberto).

## 11. Offline-first e sincronização

Qualquer posto vende sem internet; a cloud é o ponto de reunião de todos os dados, não um requisito para vender.

**Topologia**

- Cada sucursal tem um **hub local**: um serviço instalado com o POS desktop num dos computadores, que guarda os dados da sucursal e serve os outros postos pela rede local (LAN).
- Os outros postos (desktop, web, mobile) ligam-se ao hub; se o hub não estiver disponível, um posto continua em modo isolado e sincroniza depois.
- O hub sincroniza com a cloud (Postgres) quando há internet, de forma automática e incremental.
- Num cenário de um só posto, o próprio posto funciona como hub.

**Princípios de dados**

- **Eventos de domínio e livro de movimentos:** vendas, movimentos de stock e pagamentos são registos que só se acrescentam; o stock é a soma dos movimentos, nunca um número sobrescrito.
- **Documentos imutáveis:** uma venda não se apaga; anula-se por nota de crédito ou estorno, com motivo e autor.
- **Identificadores UUIDv7** gerados no cliente, para não haver colisões entre postos offline.
- **Numeração por série e posto:** cada posto tem a sua série de documentos, evitando números duplicados quando está offline.
- **Outbox e inbox:** cada cliente guarda os eventos por enviar e aplica os recebidos por ordem, de forma idempotente (reenviar não duplica).
- **Relógios:** a hora do servidor é a referência; os eventos guardam a hora do dispositivo e a ordem local.

**Conflitos**

| Situação | Regra |
| --- | --- |
| Duas vendas do mesmo produto em postos diferentes, offline | Ambas válidas; o stock é a soma dos movimentos |
| Stock fica negativo após sincronizar | Permitido por defeito (a venda aconteceu); gera alerta e pede ajuste; política configurável por loja |
| Alteração de preço ou de produto em dois sítios | Última alteração aprovada prevalece; histórico guardado |
| Utilizador desativado na cloud | Efeito no hub e postos quando sincronizarem; sessões locais podem terminar após um prazo configurável |

**Estado visível ao utilizador**

- Indicador de ligação por posto (online, só LAN, offline) e de dados por sincronizar.
- Registo de sincronização e botão de forçar sincronização para o suporte.

**Base de dados local**

- Proposta: SQLite em todos os clientes, com o mesmo esquema lógico do Postgres (definido uma só vez) e sincronização por eventos, em vez de replicar a base de dados.
- Compatibilidade com Postgres garantida por testes que correm as mesmas migrações nos dois motores.
- Alternativa por avaliar: PGlite (Postgres em WebAssembly), com menos maturidade em mobile.

**E-commerce e stock único**

- O stock disponível para venda online é o stock agregado da loja (ou de sucursais escolhidas); as vendas online criam reservas que o hub recebe quando sincroniza.
- Risco de venda a mais quando uma sucursal está offline: margem de segurança configurável por produto.

## 12. Periféricos

Os periféricos são tratados por uma camada de abstração partilhada: o resto do sistema pede "imprimir recibo" ou "abrir gaveta", e cada plataforma implementa o pedido com a sua tecnologia.

| Periférico | Desktop (Electron) | Web (PWA) | Mobile |
| --- | --- | --- | --- |
| Impressora térmica ESC/POS (USB) | Acesso direto por USB, impressão silenciosa | WebUSB em navegadores Chromium, com autorização do utilizador | Fora do MVP (impressão por Bluetooth a definir) |
| Leitor de código de barras | Normalmente age como teclado (USB ou Bluetooth) | Idem | Câmara como scanner; leitor Bluetooth como teclado |
| Gaveta de caixa | Abre por impulso enviado através da impressora | Idem, se a impressora for acessível | A definir |
| Balança | Código de barras com peso/preço embutido (MVP); protocolo serial/USB em fase posterior | Idem | Idem |
| Visor de cliente, TPA | Fora do MVP | Fora do MVP | Fora do MVP |

**Requisitos**

- Configuração por posto: escolher a impressora, o formato do papel (58 mm ou 80 mm), a gaveta e testar com uma página de teste.
- Modelos de recibo configuráveis por loja (cabeçalho, logótipo, rodapé, campos fiscais), com pré-visualização.
- Fila de impressão com repetição: se a impressora estiver desligada, o recibo fica na fila e imprime quando voltar.
- Impressão de cozinha/bar por posto (módulo restaurante).
- Lista de equipamentos homologados mantida no admin e usada pelos agentes na instalação.
- Diagnóstico: estado do periférico visível no posto e em registos para o suporte.
- Em caso de limitação do navegador, a PWA pode depender de uma pequena ponte local instalada no computador (a avaliar na R4).

## 13. Licenciamento, ativação e agentes

**Fluxo de configuração inicial (wizard)**

1. Instalar o Xavissa no computador e escolher o idioma (português por defeito).
2. Ativar com chave de licença ou conta da loja (precisa de internet nesta etapa).
3. **Identificar o agente** que faz a configuração: inicia sessão com a sua conta de agente ou indica o seu código; o agente tem de estar registado e ativo no admin. Sem agente válido a configuração não avança.
4. Escolher o **tipo de negócio** (ativa o módulo; limitado pelo pacote da licença).
5. Definir dados da loja (nome, NUIT, morada, contactos, moeda padrão, impostos, logótipo).
6. Criar a primeira sucursal, o primeiro posto e o utilizador dono/gerente.
7. Configurar periféricos e imprimir página de teste.
8. Importar catálogo (CSV/Excel) ou começar do zero; lançar stock inicial.
9. Primeira sincronização com a cloud.

**Licença**

- Token assinado (Ed25519) emitido pela cloud, contendo loja, pacote, limites, módulos, período e data de fim; a chave pública vai no cliente para validar offline.
- O dispositivo fica associado à licença; o número de dispositivos ativos não pode exceder o limite do pacote.
- Revalidação automática quando há internet e o fim do período pago se aproxima; aviso ao utilizador com antecedência configurável.
- Licença vitalícia: não expira, inclui atualizações, mas continua a ser associada à loja e aos limites do pacote.
- Transferência de licença para outro computador: feita pelo admin ou pelo dono, com registo.
- Estados: teste, ativa, em tolerância, expirada, suspensa.

**Registo e gestão de agentes (admin)**

- Cadastro de agentes: tipo (técnico próprio, revendedor, parceiro), dados, território e estado.
- Rastreio: lojas configuradas por agente, data e pacote vendido.
- Comissões: regras por tipo de agente, cálculo automático, estados (pendente, aprovada, paga) e extrato.
- Registo de visitas de suporte e avaliação (opcional).
- Permissões próprias do agente: só vê as lojas que configurou ou que lhe foram atribuídas.

## 14. Admin global, app dos donos e e-commerce

**Admin global (prioridade, R0 e R1)**

- Gestão de contas, lojas, sucursais e dispositivos de todo o projeto.
- Pacotes e preços, licenças (emitir, renovar, suspender, transferir) e faturação interna.
- Agentes, comissões e rastreio de instalações.
- Módulos de negócio disponíveis, versões do software, lançamentos e atualizações.
- Suporte: ver estado de sincronização e registos de uma loja, com permissão e auditoria.
- Utilizadores internos da Xavissa com papéis (administrador, suporte, financeiro, comercial).
- Painel com lojas ativas, licenças a expirar, receita e instalações por agente.

**App dos donos das lojas (R3)**

- Vendas, lucro e caixa em tempo quase real por loja e sucursal.
- Stock, validades a expirar, perdas e devoluções.
- Desempenho por operador e por produto.
- Alertas (caixa com diferença, stock baixo, anulações altas, licença a expirar).
- Gestão básica: utilizadores, preços e produtos, com permissões.
- Começa como web responsiva/PWA; app móvel nativa só se fizer falta.

**E-commerce (R5)**

- Uma vitrine por loja, com subdomínio ou domínio próprio, tema e dados da loja.
- Catálogo e preços sincronizados com o POS; stock único com margem de segurança.
- Carrinho, checkout e pedidos que entram no POS da sucursal indicada.
- Pagamentos: método manual no MVP (pagamento na entrega, transferência, carteira móvel com confirmação manual); integrações diretas depois.
- Entregas e levantamento na loja; estados do pedido.
- Vitrine ativada pelo pacote da licença.

## 15. Requisitos não funcionais

Os valores numéricos abaixo são propostas iniciais a confirmar com testes em equipamento real.

| Área | Requisito |
| --- | --- |
| Disponibilidade | O POS vende sem internet e sem a cloud; só a ativação inicial e a revalidação exigem ligação |
| Desempenho | Adicionar artigo ao carrinho em menos de 200 ms; fechar venda em menos de 1 s em computador modesto; catálogo de 50 000 produtos sem lentidão |
| Energia | Arranque rápido após corte; gravação por transação para não perder a venda em curso; recuperação automática |
| Segurança | Autenticação por utilizador com PIN ou palavra-passe; cifragem em trânsito (TLS) e dos dados sensíveis em repouso; permissões por papel; bloqueio automático por inatividade |
| Privacidade | Dados de clientes e de pacientes (farmácia) com acesso restrito e registo de consulta |
| Auditoria | Registo imutável de ações sensíveis, com utilizador, posto e hora |
| Cópias de segurança | Backup local automático e cópia na cloud quando houver internet; restauro guiado |
| i18n | Português (pt-MZ) por defeito; textos, datas, números e moedas em ficheiros de tradução; outros idiomas adicionáveis sem alterar código |
| Multi-moeda | MZN como padrão; outras moedas e taxas de câmbio configuráveis por loja; valores guardados com a moeda e a taxa usada |
| Acessibilidade e usabilidade | Interface clara para uso em balcão, atalhos de teclado, ecrã tátil, tamanhos de letra ajustáveis |
| Compatibilidade | Windows como plataforma principal do desktop; Linux e macOS a avaliar; Android como plataforma principal do mobile; Chromium para a PWA |
| Atualizações | Atualização automática do desktop com possibilidade de adiar; migrações de dados reversíveis; compatibilidade com versões anteriores na sincronização |
| Observabilidade | Registos locais e envio opcional de erros à cloud; painel de saúde por loja no admin |
| Testes | Testes automáticos do domínio e da sincronização, incluindo cenários de conflito e corte de ligação |

## 16. Stack tecnológica e estrutura do monorepo

A stack prioriza tecnologias maduras e uma só linguagem (TypeScript), porque uma pessoa a construir com apoio de IA ganha mais com um ecossistema grande e código partilhado entre apps.

| Camada | Proposta | Notas |
| --- | --- | --- |
| Monorepo | pnpm + Turborepo, TypeScript | Domínio e validações partilhados por todas as apps |
| Desktop POS | Electron + electron-builder | Instalador próprio e atualização automática; USB maduro para impressoras. Tauri é alternativa mais leve, mas exige Rust para periféricos |
| Hub local | Serviço Node instalado com o desktop | Reaproveita domínio e sincronização |
| POS web PWA | React + Vite | WebUSB para impressora; scanner como teclado |
| POS mobile | Expo (React Native) | Câmara como scanner; Bluetooth como teclado |
| Backend | Node + NestJS, Postgres | Módulos por vertical, filas para tarefas de fundo |
| Admin global, app dos donos | Next.js (web responsivo/PWA) | Primeiro web; app nativa depois, se necessário |
| E-commerce | Next.js multi-tenant | Vitrine por loja, leitura de catálogo e stock da cloud |
| Base local | SQLite + esquema partilhado (Drizzle) | Compatível com Postgres por esquema e testes; PGlite como alternativa a avaliar |
| Licenças | Tokens Ed25519 | Verificação offline; chave pública no cliente |
| i18n | i18next, pt-MZ por defeito | Partilhado por todas as apps |
| Qualidade | Testes de domínio, testes de sincronização, CI | Corrida das mesmas migrações em SQLite e Postgres |

**Estrutura proposta do monorepo**

```text
xavissa/
  apps/
    pos-desktop/      Electron + hub local
    pos-web/          PWA
    pos-mobile/       Expo
    owner-app/        app dos donos
    admin/            admin global
    storefront/       e-commerce multi-loja
    api/              backend (NestJS)
  packages/
    domain/           regras de negócio (stock, preços, impostos, lotes)
    modules/          módulos por vertical (retalho, boutique, farmácia, restaurante)
    sync/             protocolo, outbox/inbox, resolução de conflitos
    db/               esquema, migrações, acesso (SQLite e Postgres)
    devices/          abstração de periféricos (impressora, scanner, gaveta, balança)
    licensing/        tokens, verificação offline
    fiscal/           módulo fiscal pluggable (preparado para a AT)
    i18n/             traduções (pt-MZ, outras)
    ui/               componentes partilhados
    config/           lint, tsconfig, utilitários
```

## 17. Roadmap, releases e critérios de aceitação

O produto sai em seis releases, começando pelas fundações e pelo POS desktop com o admin, que são as prioridades.

&#91;embedded content: roadmap · R0 a R5 com critérios\]

Os critérios abaixo são propostas a validar; as datas ficam por definir até haver estimativas.

| Release | Entrega | Critérios de aceitação (proposta) |
| --- | --- | --- |
| R0 Fundações | Monorepo e CI, esquema de dados, protocolo de sincronização, tokens de licença, admin com lojas, pacotes, licenças, agentes e comissões | Dois postos simulados vendem offline e sincronizam sem duplicados nem stock errado; licença emitida no admin valida offline; agente registado identificado na configuração |
| R1 POS desktop | Instalador, assistente de configuração, núcleo (vendas, caixa, stock, perdas, devoluções, compras, clientes, relatórios), módulos de retalho/mercearia e boutique, hub local, impressora USB, leitor e gaveta | Um agente instala e configura sem apoio de desenvolvimento; um dia de vendas reais com corte de internet e de energia sem perda de dados; fecho de caixa e relatórios batem com as vendas |
| R2 Farmácia e restaurante/bar | Lotes e FEFO, receitas e controlados, mesas, comandas, cozinha e bar, baixa por receita | Fluxos validados por um operador real de cada setor; validades e FEFO corretos; baixa de ingredientes correta |
| R3 App dos donos | Vendas, lucro, stock, perdas e alertas por loja e sucursal; gestão básica | Dono acompanha várias sucursais à distância com dados coerentes com o POS |
| R4 POS mobile e PWA | Venda completa no telemóvel e no navegador, scanner por câmara, WebUSB | Venda, devolução e fecho de caixa funcionam e sincronizam com o hub |
| R5 E-commerce | Vitrine por loja, carrinho, checkout, pedidos, stock único | Pedido online reduz o stock e entra no POS da sucursal; cada loja tem a sua vitrine |

## 18. Decisões em aberto e próximos passos

| Tema | Questão | Estado |
| --- | --- | --- |
| Fiscal | Requisitos da AT (certificação de software, numeração, assinatura, SAF-T) ainda desconhecidos; consultar contabilista ou especialista | Em aberto |
| Base local | SQLite com sincronização por eventos (recomendado) ou PGlite? | Por decidir |
| Desktop | Electron (recomendado) ou Tauri? | Por decidir |
| Pagamentos | Confirmar registo manual no MVP; que carteiras móveis integrar primeiro e quando | Por decidir |
| Balança | Modelo e protocolo; no MVP só código de barras com peso/preço | Em aberto |
| Licenças | Preços dos pacotes, períodos disponíveis, política de trial e comportamento no fim da licença | Em aberto |
| Comissões | Percentagens e regras por tipo de agente | Em aberto |
| Farmácia | Requisitos legais e de controlados em Moçambique; validação com farmacêuticos | Em aberto |
| Restaurante | Fluxos de cozinha e mesas; validação com operadores reais | Em aberto |
| Marca e domínios | Nome comercial, domínio, subdomínios das vitrines | Em aberto |

**Próximos passos**

- [ ] Validar este documento e fechar as decisões marcadas "Por decidir".
- [ ] Investigar requisitos fiscais da AT.
- [ ] Definir metas numéricas das métricas de sucesso (secção 3).
- [ ] Criar o monorepo e o esqueleto das apps e pacotes.
- [ ] Desenhar o esquema de dados e o protocolo de sincronização (R0).
- [ ] Escolher e testar a lista inicial de impressoras e leitores.
