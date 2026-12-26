# Contagem de clientes — Best Pizza & Kebab

O painel privado `/gestao/clientes` regista vendas pagas e pessoas efetivamente atendidas na loja, quando o número é conhecido. A origem é declarada (não uma atribuição causal comprovada). Entregas ao domicílio contam como vendas, não visitas. Não se recolhem nomes, contactos nem identificadores de dispositivos. Os registos anulados não contam. O identificador do formulário impede duplicação por reenvio do mesmo pedido; não impede registo manual duplicado em formulários diferentes.

## Ativação (não ativar antes de aprovação)
- A migração `db/migrations/20261225_customer_visits.sql` já foi testada e aplicada à base Neon `best_pizza_kebab`, projeto `sweet-union-34021278`. Não repetir na produção: a tabela e a vista existem. A base de produção não contém os dados de teste.
- Criar uma role PostgreSQL exclusiva de aplicação com LOGIN e uma senha aleatória forte em ambiente privado, sem privilégios de owner/superuser. Executar como administrador:
  ```sql
  GRANT CONNECT ON DATABASE best_pizza_kebab TO customer_counter;
  GRANT USAGE ON SCHEMA public TO customer_counter;
  GRANT SELECT, INSERT ON customer_visits TO customer_counter;
  GRANT UPDATE (voided_at) ON customer_visits TO customer_counter;
  GRANT SELECT ON customer_visits_daily TO customer_counter;
  ```
  Verificar que a role não herda privilégios administrativos e não consegue apagar/criar tabelas.
- Configurar como **secrets** do Worker (nunca no Git nem no bundle público): `CUSTOMER_DATABASE_URL` (URI pooled da role exclusiva Neon) e `CUSTOMER_COUNTER_PASSWORD` (senha aleatória ASCII de pelo menos 24 caracteres; utilizador HTTP Basic `gestao`). Usar apenas HTTPS. Não partilhar credenciais no código nem por mensagens.
- Compilar `npm run build:cloudflare`, testar o Worker com configuração privada e publicar apenas após aprovação. Confirmar que a rota pública e os recursos estáticos não se alteraram, que a gestão responde 401 sem senha, e que o registo é persistido e aparece no painel. Usar ambiente de teste para transações de QA, não a produção.
- O servidor devolve 503 se estiver sem configuração ou se a base falhar. O painel não possui link público, está protegido por autenticação, sem cache e com noindex. Antes de disponibilizar, configurar proteção contra tentativa repetida de autenticação no Cloudflare (Access ou rate limit conforme disponibilidade) e transmitir a senha ao responsável por canal seguro.

## Utilização
Depois de receber o pagamento, selecionar canal do pedido, origem indicada, quantidade de pessoas se realmente estiveram na loja e valor total opcional. Confirmar venda paga. Uma venda por submissão. Se duplicada por engano, anular no histórico. O painel mostra os últimos sete dias em hora de Lisboa. O histórico apresenta até 20 registos ativos.

O total de pessoas é a soma de presenças registadas, não clientes únicos. A faturação é apenas a soma dos valores introduzidos. Não há integração Google, POS, WhatsApp oficial nem monitorização de tráfego nesta fase.

## Produtos e tempos (extensão)
- Migração `20261225_order_product_timing.sql` aplicada à produção Neon, depois de teste em branch isolada. Dados de teste excluídos. Não reaplicar.
- O catálogo é gerado do menu verificado (`node scripts/generate-order-catalog.mjs`); 97 produtos e 112 variantes à data. A identidade é `productId` + `variantId`, não o nome traduzido. O preço final é o valor efetivamente registado pelo funcionário; não se confia em preços enviados pelo browser.
- Na Cloudflare, confirmar que o namespace de rate limiting `2026122501` está livre na conta e que o binding `CUSTOMER_INTENT_LIMITER` está ativo. A rota pública POST `/api/order-intent` só regista intenção, sem identificação pessoal, e falha fechada quando não configurada. O WhatsApp permanece funcional se o registo falhar. O identificador da intenção pode ser correlacionado pelo funcionário com a mensagem recebida.
- Depois de receber a mensagem, usar o botão de confirmação. Marcar pronto, chegada, entrega e saída quando realmente ocorrerem. Não inventar tempos; os campos desconhecidos ficam em branco. A hora de recolha é uma preferência relativa (15, 30, 45, 60 ou 90 minutos, ou assim que pronto), não promessa de disponibilidade.
- No formulário de venda, colar a referência confirmada para importar os artigos; se for preciso corrigir, selecionar artigos manualmente. Sem referência, selecionar produtos de balcão (até 10 linhas distintas por registo). Só vendas pagas não anuladas contam em `customer_products_daily`. Um pedido pago com referência não pode ser contado duas vezes. O painel mostra até 50 intenções recentes de 7 dias; os números da base não dependem desse limite visual.
- Permissões adicionais à role limitada, a executar pelo administrador antes de ativar:
```sql
GRANT SELECT, INSERT ON order_intents TO customer_counter;
GRANT UPDATE (confirmed_at, ready_at, arrived_at, handed_over_at, left_at, cancelled_at) ON order_intents TO customer_counter;
GRANT SELECT ON customer_products_daily, order_timing_daily TO customer_counter;
```
- Rever política de privacidade antes de publicar: explicar que a referência, itens e pedido de recolha são registados ao continuar para WhatsApp. Não guardar IP na base; o binding usa-o apenas para limitação do tráfego. Definir retenção de intenções sem confirmação (por exemplo, 30 dias), sem apagar encomendas ligadas a registos comerciais. Não é uma integração WhatsApp oficial nem uma medição automática de presença física.
- Antes do merge: executar build completo e integração Worker↔Neon com a role de aplicação e secrets seguros; testar fluxo de recolha na versão de preview, incluindo fallback se o endpoint falhar, disponibilidade, idiomas e tamanhos. Confirmar que o catálogo corresponde ao menu em produção e que o horário publicado se mantém inalterado.
