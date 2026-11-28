FROM node:20-slim
WORKDIR /app
COPY package.json server.js index.html ./
ENV NODE_ENV=production
EXPOSE 8080
CMD ["node", "server.js"]
