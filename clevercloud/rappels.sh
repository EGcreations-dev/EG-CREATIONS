#!/bin/bash -l
# Rappels de la veille sur Clever Cloud (l'équivalent de vercel.json), chaque jour à 16 h UTC.
curl -fsS -H "Authorization: Bearer ${CRON_SECRET}" "http://127.0.0.1:${PORT:-8080}/api/cron/rappels"
