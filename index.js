import express from 'express';
import http from 'node:http';
import { createBareServer } from "@tomphttp/bare-server-node";
import cors from 'cors';
import path from 'node:path';
import { hostname } from "node:os";

const LISTEN_PORT = 8080;
const ROOT_DIR = process.cwd();

const bareGateway = createBareServer('/gateway/');
const webApp = express();
const httpServer = http.createServer();

webApp.use(express.json());
webApp.use(express.urlencoded({ extended: true }));
webApp.use(express.static(path.join(ROOT_DIR, 'public')));
webApp.use('/assets', express.static(path.join(ROOT_DIR, 'uv')));
webApp.use(cors());

const routes = [
  {
    route: '/home',
    file: 'index.html'
  },
  {
    route: '/gateway',
    file: 'proxy.html'
  }
];

for (const item of routes) {
  webApp.get(item.route, (req, res) => {
    res.sendFile(path.join(ROOT_DIR, 'public', item.file));
  });
}

httpServer.on('request', (req, res) => {
  if (bareGateway.shouldRoute(req)) {
    bareGateway.routeRequest(req, res);
    return;
  }

  webApp(req, res);
});

httpServer.on('upgrade', (req, socket, head) => {
  if (bareGateway.shouldRoute(req)) {
    bareGateway.routeUpgrade(req, socket, head);
    return;
  }

  socket.end();
});

httpServer.on('listening', () => {
  const address = httpServer.address();

  console.log('Listening on:');
  console.log(`\thttp://localhost:${address.port}`);
  console.log(`\thttp://${hostname()}:${address.port}`);
  console.log(
    `\thttp://${address.family === 'IPv6'
      ? `[${address.address}]`
      : address.address
    }:${address.port}`
  );
});

httpServer.listen({
  port: LISTEN_PORT,
});

const closeServer = () => {
  console.log('SIGTERM signal received: closing HTTP server');

  httpServer.close();
  bareGateway.close();

  process.exit(0);
};

process.on('SIGINT', closeServer);
process.on('SIGTERM', closeServer);
