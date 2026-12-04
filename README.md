# DW-PI – Data Warehouse de Produção Intelectual (UCM / SAI / CPD)

Protótipo funcional e documentação de testes do projeto de **Teste e Qualidade de Software** (**CEUB – FATECS**, 2º Semestre / 2026), desenvolvido pelo **Grupo G-08**.

## Como executar o projeto

Não é necessário instalar nenhuma dependência ou servidor. Basta abrir o arquivo `index.html` em qualquer navegador moderno (Chrome, Edge ou Firefox).

Os dados são mantidos em memória: ao recarregar a página, o sistema retorna ao estado inicial (equivalente ao script `reset_dw_test_environment.sql`).

### Contas de teste

| Perfil | Usuário | Senha |
| :--- | :--- | :--- |
| Administrador CPD | `admin_cpd` | `senha_adm123` |
| Gestor SAI | `gestor_sai` | `senha_sai123` |
| Diretor Reitoria | `diretor_geral` | `senha_dir123` |
| Chefe de Departamento (Computação) | `chefe_dept_cs` | `senha_chefe123` |
| Docente | `leitor_comum` | `senha_doc123` |

A tela de login possui botões de preenchimento rápido. Após 3 tentativas de senha incorretas, a conta é bloqueada.

### Rotas (para testar o controle de acesso RBAC pela barra de endereço)

`#/admin/etl`, `#/admin/logs`, `#/sai/relatorios`, `#/sai/relatorios/consolidado`, `#/sai/quarentena`, `#/dw/dep/indicadores?dept=medicina`, `#/docente/producoes`

## Como executar os testes automatizados

Abra `tests/test-runner.html` no navegador (ou clique em **Abrir Testes** na barra superior). Os 13 casos de teste (`CT01` a `CT13`) são executados automaticamente e o resumo é exibido na tela.

## Estrutura do repositório

* `index.html`, `css/`, `js/app.js`: interface web do protótipo
* `js/dw.js`: regras de negócio (ETL, desduplicação, consultas OLAP, indicadores, projeção orçamentária e RBAC)
* `tests/`: suíte de testes automatizados (`CT01`–`CT13`)
* `docs/`: documentação formal de Engenharia de Qualidade e Testes (Artefatos 01 a 06)

## Limitações do protótipo

* **Persistência em memória (sem PostgreSQL):** dados gerados por massa inicial fixa (30 docentes, 320 produções e 14 departamentos).
* **Exportação de relatórios:** disponível apenas em CSV e XML nesta versão front-end (PDF com hash de autenticidade e XLSX com fórmulas dependem de backend).
* **Dimensão Docente (SCD Tipo 2):** não implementado no protótipo (o departamento é vinculado diretamente à produção no momento da carga).

## Equipe — Grupo G-08

* **Instituição:** Centro Universitário de Brasília (CEUB) – FATECS
* **Disciplina:** Teste e Qualidade de Software
* **Professor Orientador:** Prof. Leonardo Pol
* **Integrantes:**
  * **Breno Manuel Caixeta França** – Elaboração dos Artefatos de Requisitos, Casos de Uso e Testes
  * **Thiago Fernandes Garcia Correa** – Revisão Técnica, Validação de Qualidade e Prototipação
