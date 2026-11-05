FROM node:24-slim

# Sin Chromium/Puppeteer: Baileys habla WhatsApp Web por WebSocket directo,
# por eso esta imagen se queda liviana y cabe en el plan de $5/mes de Railway.
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

COPY src ./src

ENV NODE_ENV=production

CMD ["node", "src/index.js"]
