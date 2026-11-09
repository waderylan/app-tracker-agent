FROM tailscale/tailscale:v1.102.4 AS tailscale
FROM ghcr.io/openclaw/openclaw:2026.10.9@sha256:1a2a3ce113e435039dbeac5ae261759bb4759908563d91c81059e896b38c5d98
USER root
ADD --checksum=sha256:279bc3a03c1919d774e268ef229949f45b753a0e21257f9fb315b05be7a40ea9 https://github.com/openclaw/gogcli/releases/download/v0.47.1/gogcli_0.47.1_linux_amd64.tar.gz /tmp/gogcli.tar.gz
RUN tar -xzf /tmp/gogcli.tar.gz -C /usr/local/bin ./gog && rm /tmp/gogcli.tar.gz && gog --version
COPY --from=tailscale /usr/local/bin/tailscale /usr/local/bin/tailscale
COPY --from=tailscale /usr/local/bin/tailscaled /usr/local/bin/tailscaled
WORKDIR /opt/a3
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --omit=dev --no-audit --no-fund
COPY --chown=node:node deploy ./deploy
COPY --chown=node:node plugin ./plugin
COPY --chown=node:node pipeline ./pipeline
COPY --chown=node:node router ./router
COPY --chown=node:node workspace ./workspace-seed
COPY --chown=node:node skills ./skills-seed
RUN chmod -R go-w /opt/a3 && mkdir -p /mnt/agent-state /var/run/tailscale && chown node:node /mnt/agent-state /var/run/tailscale
USER node
ENV NODE_ENV=production GOG_KEYRING_BACKEND=file OPENCLAW_DEBUG_MODEL_TRANSPORT=1
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=240s CMD node -e "fetch('http://127.0.0.1:8080/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["node", "/opt/a3/deploy/boot.ts"]
