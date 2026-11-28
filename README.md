# Chat IA com pesquisa na web

Chat em português que pesquisa na web e responde em tempo real, com links das fontes.
Arquivos: `server.js` (servidor, guarda a chave), `index.html` (tela do chat), `Dockerfile` e `deploy.sh` (publicação).

## 1) Rodar no seu computador (opcional)
Precisa do Node.js 18 ou mais novo.

    ANTHROPIC_API_KEY=sua_chave node server.js

Abra http://localhost:3000

## 2) Subir para o GitHub
1. Crie um repositório vazio em github.com (botão "New"), sem README.
2. Na pasta do projeto:

        git init
        git add .
        git commit -m "Primeira versão"
        git branch -M main
        git remote add origin https://github.com/SEU_USUARIO/chat-ia.git
        git push -u origin main

O `.gitignore` já impede que o arquivo `.env` com a chave seja enviado. Nunca coloque a chave no código.

## 3) Publicar no Google Cloud Run
1. Crie uma conta em cloud.google.com e um projeto novo. O Google pede cartão para ativar o faturamento, mas o Cloud Run tem uma faixa gratuita mensal (cerca de 2 milhões de requisições; confira os valores atuais em cloud.google.com/run/pricing).
2. Instale o Google Cloud CLI (cloud.google.com/sdk) e rode `gcloud auth login`.
3. Na pasta do projeto, rode:

        ./deploy.sh ID_DO_SEU_PROJETO

   Ele pede a sua chave da API, guarda no Secret Manager e publica. No final mostra o endereço (Service URL).

Para atualizar depois de mudar o código, rode `./deploy.sh ID_DO_SEU_PROJETO` de novo.

## Custos e segurança
- O Google Cloud Run tem faixa gratuita, mas a API da Anthropic é cobrada por uso, separado do Google.
- O servidor limita cada visitante a 10 perguntas por minuto e 20 mensagens de histórico, para proteger o seu gasto.
- Defina um limite de gastos no console da Anthropic e crie um alerta de orçamento no Google Cloud (menu Faturamento > Orçamentos e alertas).
- O app é público: qualquer pessoa com o link pode usar, e o custo das respostas vai para a sua conta.
