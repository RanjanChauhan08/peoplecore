FROM node:20-slim
WORKDIR /app
COPY automation-worker/package.json ./
RUN npm install --omit=dev
COPY automation-worker/src ./src
CMD ["node", "src/worker.js"]
