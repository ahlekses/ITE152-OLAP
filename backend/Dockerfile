FROM node:22

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm install -g node-pre-gyp

RUN npm install

COPY . .

EXPOSE 5000

CMD ["node", "signaling-kafka.js"]
