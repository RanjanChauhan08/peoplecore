FROM node:20-slim
WORKDIR /app
COPY backend/package.json ./
RUN npm install --omit=dev
COPY backend/src ./src
COPY database ./database
ENV PORT=4000
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=5 \
  CMD sh -c 'node -e "require(\"http\").get(\"http://localhost:\" + (process.env.PORT||4000) + \"/healthz\", r => process.exit(r.statusCode===200?0:1)).on(\"error\",()=>process.exit(1))"'
CMD ["node", "src/server.js"]
