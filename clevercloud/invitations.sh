#!/bin/bash -l
# Envoi des invitations en attente (e-mails et SMS), par petits lots, toutes les 10 minutes.
curl -fsS -H "Authorization: Bearer ${CRON_SECRET}" "http://127.0.0.1:${PORT:-8080}/api/cron/invitations"
