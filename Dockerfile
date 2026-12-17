FROM node:24-bookworm-slim

# Install FFmpeg
RUN apt-get update && \
    apt-get install -y ffmpeg  && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy dependency definitions
COPY package*.json ./

# Install Production dependencies
RUN npm install --omit=dev
    
# Copy application source
COPY src ./src

EXPOSE 3000

CMD ["node", "src/server.js"]
