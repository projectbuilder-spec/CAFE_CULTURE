FROM node:24-slim

WORKDIR /app

# Install & build server
COPY server/package*.json ./server/
RUN cd server && npm ci

COPY server ./server
RUN cd server && npm run build

# Install & build client
COPY client/package*.json ./client/
RUN cd client && npm ci

COPY client ./client
RUN cd client && npm run build

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

WORKDIR /app/server
CMD ["node", "dist/index.js"]
