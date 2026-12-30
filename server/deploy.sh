#!/bin/bash
# Puts the match server on Google Cloud Run. Run it in Cloud Shell: bash server/deploy.sh
set -euo pipefail
cd "$(dirname "$0")"
PROJECT=$(gcloud config get-value project 2>/dev/null)
[ -n "$PROJECT" ] || { echo "Choose a project first: gcloud config set project YOUR_PROJECT_ID"; exit 1; }
REGION=us-west1; BUCKET="$PROJECT-deck-lab"; SA="deck-lab-server@$PROJECT.iam.gserviceaccount.com"
echo "Setting up in project $PROJECT. This takes about 5 to 10 minutes."
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com storage.googleapis.com iam.googleapis.com
gcloud iam service-accounts describe "$SA" >/dev/null 2>&1 || { gcloud iam service-accounts create deck-lab-server --display-name="Deck Lab match server"; sleep 10; }
gcloud storage buckets describe "gs://$BUCKET" >/dev/null 2>&1 || gcloud storage buckets create "gs://$BUCKET" --location=$REGION --uniform-bucket-level-access --public-access-prevention
# The server can only touch its own usage file.
gcloud storage buckets add-iam-policy-binding "gs://$BUCKET" --member="serviceAccount:$SA" --role=roles/storage.objectUser >/dev/null
gcloud run deploy deck-lab --source . --region $REGION --service-account "$SA" --allow-unauthenticated \
  --cpu 2 --memory 3Gi --concurrency 30 --min-instances 0 --max-instances 1 --timeout 900 --execution-environment gen2 \
  --add-volume name=usage,type=cloud-storage,bucket=$BUCKET --add-volume-mount volume=usage,mount-path=/usage \
  --set-env-vars USAGE_FILE=/usage/usage.json,WORKERS=2,PER_DAY=60,MONTH_SECONDS=75000 --quiet
echo; echo "Match server address:"; gcloud run services describe deck-lab --region $REGION --format='value(status.url)'
