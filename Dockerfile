FROM node:22-alpine

WORKDIR /app

COPY package.json ./
COPY shared/package.json ./shared/
COPY server/package.json ./server/
COPY client/package.json ./client/

RUN npm install --omit=dev \
  && npm --prefix shared install --omit=dev \
  && npm --prefix server install --omit=dev \
  && npm --prefix client install

COPY shared ./shared
COPY client ./client
COPY server ./server

RUN npm run build

ENV NODE_ENV=production
ENV SERVE_CLIENT=true
EXPOSE 5000

CMD ["npm", "--prefix", "server", "start"]

