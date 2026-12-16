
FROM node:24-alpine

WORKDIR /app

COPY app/app.js app/server.js ./
COPY app/public ./public

ARG APP_VERSION=local
ENV APP_VERSION=$APP_VERSION

RUN rm -rf /usr/local/lib/node_modules/npm \
           /usr/local/lib/node_modules/corepack \
           /opt/yarn-v1.22.22 \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx \
             /usr/local/bin/corepack /usr/local/bin/yarn \
             /usr/local/bin/yarnpkg

USER node

EXPOSE 3000

CMD ["node", "server.js"]
