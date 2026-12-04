FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.js ./
COPY lib ./lib
COPY public ./public
RUN mkdir -p data
ENV NODE_ENV=production PORT=3000 DATA_FILE=/app/data/items.json
EXPOSE 3000
CMD ["node", "server.js"]
