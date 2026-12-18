#!/usr/bin/env bash
set -euo pipefail

repo='automacaopaivaimobiliaria26/wtc-uberlandia-preview'
remote="https://github.com/${repo}.git"

if ! command -v git >/dev/null 2>&1; then
  echo 'Erro: instale o Git antes de continuar.' >&2
  exit 1
fi
if ! command -v gh >/dev/null 2>&1; then
  echo 'Erro: instale o GitHub CLI (gh) antes de continuar.' >&2
  exit 1
fi

if ! gh auth status --hostname github.com >/dev/null 2>&1; then
  gh auth login --hostname github.com --git-protocol https --web
fi

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  git init
fi
git add .
if ! git diff --cached --quiet; then
  git commit -m 'Add WTC Uberlandia static site and Docker deploy config'
fi
git branch -M main
if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$remote"
else
  git remote add origin "$remote"
fi
git push -u origin main
