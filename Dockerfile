FROM node:24-alpine
WORKDIR /app
COPY app/app.js app/server.js ./
COPY app/public ./public
ARG APP_VERSION=local
ENV APP_VERSION=$APP_VERSION
USER node
EXPOSE 3000
CMD ["node", "server.js"]
