FROM nginx:stable-alpine3.24
RUN apk update && apk upgrade --no-cache
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY . /usr/share/nginx/html/wtc-uberlandia-preview/
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1/wtc-uberlandia-preview/ || exit 1
