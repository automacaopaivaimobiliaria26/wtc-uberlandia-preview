FROM cgr.dev/chainguard/nginx:latest
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY . /usr/share/nginx/html/wtc-uberlandia-preview/
EXPOSE 8080
