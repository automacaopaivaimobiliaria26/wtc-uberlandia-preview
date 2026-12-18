# Publicação do WTC Uberlândia em VPS

Pacote estático preparado para a rota:

`https://www.paivanegociosimobiliarios.com.br/wtc-uberlandia-preview/`

## Conteúdo

`index.html` e as pastas `css/`, `js/` e `assets/` (imagens, fontes, logos, pôsteres e vídeos) estão no mesmo diretório. Os caminhos foram mantidos relativos, então o pacote funciona dentro do subdiretório escolhido. O pacote inclui cerca de 60 MB de vídeos. Não depende do domínio Vercel da apresentação original; os únicos acessos externos são os links do WhatsApp e do site da Paiva.

## Instalação simples (Nginx ou Apache com document root)

1. Faça backup do diretório do site atual.
2. Envie e extraia **a pasta `wtc-uberlandia-preview/` inteira** dentro do document root que atende `www.paivanegociosimobiliarios.com.br`. Por exemplo, se o document root for `/var/www/site`, o arquivo deverá ficar em `/var/www/site/wtc-uberlandia-preview/index.html`.
3. Preserve as subpastas `assets/`, `css/` e `js/` sem renomear.
4. Confirme que o servidor entrega `index.html` ao abrir `/wtc-uberlandia-preview/` e que o domínio já está usando HTTPS.
5. Teste a URL canônica com a barra final: `https://www.paivanegociosimobiliarios.com.br/wtc-uberlandia-preview/`.

Se o VPS usa o document root normal e já atende arquivos estáticos, em geral não é necessária configuração adicional de rota. O arquivo `nginx-location.example.conf` mostra uma opção caso o virtual host exija uma regra específica. Altere o caminho `/var/www/paiva/public` para o document root real antes de usar e valide a configuração com `nginx -t` antes de recarregar o Nginx.

## Verificação depois do envio

- Abra a rota em janela anônima e confirme a capa e a galeria de empreendimentos.
- Teste o link de telefone, o botão de WhatsApp e o site.
- No navegador, confirme que imagens, estilos e scripts são servidos sob `/wtc-uberlandia-preview/` (sem erros 404).
- Se houver cache agressivo, purgue o cache do HTML após atualizar os arquivos.

Este pacote apenas prepara os arquivos; ele não altera DNS, Nginx, Apache nem o servidor.
