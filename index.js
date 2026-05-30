import express from "express";
import http from "node:http";
import path from "node:path";
import cors from "cors";
import { hostname } from "node:os";
import { createBareServer } from "@tomphttp/bare-server-node";

const ROOT_DIRECTORY = process.cwd();

const webApplication = express();

const networkServer = http.createServer();

const tunnelGateway = createBareServer("/gateway/");

const LISTEN_PORT = 8080;

webApplication.use(express.json());

webApplication.use(
  express.urlencoded({
    extended: true
  })
);

webApplication.use(cors());

webApplication.use(
  express.static(
    path.join(ROOT_DIRECTORY, "public")
  )
);

webApplication.use(
  "/assets",
  express.static(
    path.join(ROOT_DIRECTORY, "assets")
  )
);

webApplication.get("/", (request, response) => {
  response.sendFile(
    path.join(
      ROOT_DIRECTORY,
      "public",
      "home.html"
    )
  );
});

webApplication.get("/navigator", (request, response) => {
  response.sendFile(
    path.join(
      ROOT_DIRECTORY,
      "public",
      "navigator.html"
    )
  );
});

networkServer.on(
  "request",
  (request, response) => {

    if (
      tunnelGateway.shouldRoute(
        request
      )
    ) {
      tunnelGateway.routeRequest(
        request,
        response
      );

      return;
    }

    webApplication(
      request,
      response
    );
  }
);

networkServer.on(
  "upgrade",
  (request, socket, head) => {

    if (
      tunnelGateway.shouldRoute(
        request
      )
    ) {
      tunnelGateway.routeUpgrade(
        request,
        socket,
        head
      );

      return;
    }

    socket.end();
  }
);

networkServer.listen(
  {
    port: LISTEN_PORT
  }
);

networkServer.on(
  "listening",
  () => {

    const addressInfo =
      networkServer.address();

    console.log("");
    console.log(
      "Server Started"
    );

    console.log(
      `http://localhost:${addressInfo.port}`
    );

    console.log(
      `http://${hostname()}:${addressInfo.port}`
    );

    console.log(
      `http://${addressInfo.address}:${addressInfo.port}`
    );

    console.log("");
  }
);

function gracefulShutdown() {

  console.log(
    "Server stopping..."
  );

  networkServer.close();

  tunnelGateway.close();

  process.exit(0);
}

process.on(
  "SIGINT",
  gracefulShutdown
);

process.on(
  "SIGTERM",
  gracefulShutdown
);
