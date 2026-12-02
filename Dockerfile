FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev && npm cache clean --force

COPY server.js ./

ENV HOST=0.0.0.0
ENV PORT=25434
EXPOSE 25434

USER node
CMD ["npm", "start"]
