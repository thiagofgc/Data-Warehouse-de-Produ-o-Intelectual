# DW-PI – Data Warehouse de Produção Intelectual (UCM / SAI / CPD)

Protótipo funcional e documentação de testes do trabalho de **Teste e Qualidade de Software** (CEUB – Ciência da Computação), Grupo G-08.

## Como executar o projeto

Não precisa instalar nada. Abra o arquivo `index.html` em qualquer navegador (Chrome, Edge, Firefox).
Os dados ficam em memória: ao recarregar a página o sistema volta ao estado baseline (equivale ao `reset_dw_test_environment.sql`).

### Contas de teste

| Perfil | Usuário | Senha |
|---|---|---|
| Administrador CPD | `admin_cpd` | `senha_adm123` |
| Gestor SAI | `gestor_sai` | `senha_sai123` |
| Diretor Reitoria | `diretor_geral` | `senha_dir123` |
| Chefe de Departamento (Computação) | `chefe_dept_cs` | `senha_chefe123` |
| Docente | `leitor_comum` | `senha_doc123` |

A tela de login tem botões de preenchimento rápido. Após 3 senhas erradas a conta é bloqueada.

### Rotas (para testar o RBAC pela barra de endereço)

`#/admin/etl`, `#/admin/logs`, `#/sai/relatorios`, `#/sai/relatorios/consolidado`, `#/sai/quarentena`, `#/dw/dep/indicadores?dept=medicina`, `#/docente/producoes`

## Como executar os testes automatizados

Abra `tests/test-runner.html` no navegador (ou clique em **Abrir Testes** na barra superior). Os 13 casos de teste (CT01 a CT13) rodam automaticamente e o resumo aparece na tela.

## Estrutura

- `index.html`, `css/`, `js/app.js`: interface
- `js/dw.js`: regras de negócio (ETL, desduplicação, OLAP, indicadores, orçamento, RBAC)
- `tests/`: suíte CT01–CT13
- `docs/`: documentos dos Templates 01 a 06

## Limitações do protótipo

- Sem PostgreSQL: dados em memória, gerados por seed fixo (30 docentes, 320 produções, 14 departamentos).
- Exportação apenas em CSV e XML (PDF com hash e XLSX com fórmulas dependem de backend).
- SCD Tipo 2 não implementado (o departamento é gravado na produção no momento da carga).
