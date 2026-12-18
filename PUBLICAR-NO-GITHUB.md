# Enviar este projeto ao GitHub

Este pacote contém o site completo e a configuração Docker/Nginx. Para enviar os arquivos ao repositório vazio `automacaopaivaimobiliaria26/wtc-uberlandia-preview`:

1. Extraia `wtc-uberlandia-preview-repositorio.zip`.
2. Abra um terminal dentro da pasta `wtc-uberlandia-preview`.
3. Execute `./PUBLICAR-NO-GITHUB.sh`.
4. Se solicitado, autentique o GitHub CLI e aprove o acesso necessário para fazer push.

O script cria o commit na branch `main`, configura o remoto solicitado e envia os arquivos. Requer `git`, `gh` (GitHub CLI) e acesso à internet.

## Comandos equivalentes

```bash
gh auth login --hostname github.com --git-protocol https --web
git init
git add .
git commit -m "Add WTC Uberlandia static site and Docker deploy config"
git branch -M main
git remote add origin https://github.com/automacaopaivaimobiliaria26/wtc-uberlandia-preview.git
git push -u origin main
```
