FROM node:24-bookworm-slim AS build
WORKDIR /app

COPY .yarn/releases ./.yarn/releases
COPY package.json yarn.lock .yarnrc.yml ./
RUN yarn install --immutable

COPY index.html vite.config.ts tsconfig.json tsconfig.node.json ./
COPY src ./src
COPY public ./public
RUN yarn build

FROM nginx:alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
