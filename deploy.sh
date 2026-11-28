#!/usr/bin/env bash
# Publica o app no Google Cloud Run. Uso: ./deploy.sh ID_DO_PROJETO
set -e
PROJECT_ID="${1:?Uso: ./deploy.sh ID_DO_PROJETO}"
REGION="us-central1"
SERVICE="chat-ia"

gcloud config set project "$PROJECT_ID"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com

read -r -s -p "Cole sua chave ANTHROPIC_API_KEY (não aparece na tela): " KEY; echo
printf '%s' "$KEY" | gcloud secrets create anthropic-api-key --data-file=- 2>/dev/null \
  || printf '%s' "$KEY" | gcloud secrets versions add anthropic-api-key --data-file=-

PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
gcloud secrets add-iam-policy-binding anthropic-api-key \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role=roles/secretmanager.secretAccessor >/dev/null

gcloud run deploy "$SERVICE" --source . --region "$REGION" \
  --allow-unauthenticated --max-instances 2 --memory 256Mi \
  --set-secrets ANTHROPIC_API_KEY=anthropic-api-key:latest

echo "Pronto! O endereço do seu app aparece acima em Service URL."
