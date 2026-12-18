Understand what we just configured
   

    |       Instruction                 |   	    Purpose                             |
    |___________________________________|_______________________________________________|
    | FROM node:24-bookworm-slim	    | Uses a lightweight Node.js Linux image        |
    |-----------------------------------------------------------------------------------|
    | RUN apt-get update && \	        | Downloads the latest list of available        |
    | apt-get install -y ffmpeg && \    | s/w packages and versions. Installs           |
    | rm -rf /var/lib/apt/lists/*       | FFmpeg inside the container. Force deletes    |
    |                                   | the cached package index files downloaded     |
    |-----------------------------------------------------------------------------------|
    | WORKDIR /app	                    | Sets the working directory                    |
    |-----------------------------------------------------------------------------------|
    | COPY package*.json ./	            | Copies dependency files                       |
    |-----------------------------------------------------------------------------------|
    | npm install	                    | Installs Express                              |
    |-----------------------------------------------------------------------------------|
    | COPY src ./src	                | Copies our microservice code                  |
    |-----------------------------------------------------------------------------------|
    | EXPOSE 3000	                    | Documents the application port                |
    |-----------------------------------------------------------------------------------|
    | CMD ["node", "src/server.js"]     | Starts the Node.js service                    |
    |-----------------------------------------------------------------------------------|