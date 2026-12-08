# CarMaint – PocketBase serves both the API and the website (pb_public) from a single container.
FROM alpine:3.24

ARG PB_VERSION=0.43.0
# Set automatically by "docker buildx" (amd64, arm64, arm)
ARG TARGETARCH
# CarMaint version, set by the GitHub workflow (e.g. 0.1.0 or edge)
ARG VERSION=dev

# poppler-utils renders the PDF previews (pdfinfo, pdftoppm); font-liberation replaces
# the standard PDF fonts (Helvetica, Times, Courier) that are often not embedded
RUN set -eux; \
    apk add --no-cache ca-certificates tzdata wget unzip poppler-utils font-liberation; \
    arch="${TARGETARCH:-$(uname -m)}"; \
    case "$arch" in \
      amd64|x86_64)  arch=amd64 ;; \
      arm64|aarch64) arch=arm64 ;; \
      arm|armv7l)    arch=armv7 ;; \
      *) echo "Unsupported architecture: $arch" >&2; exit 1 ;; \
    esac; \
    zip="pocketbase_${PB_VERSION}_linux_${arch}.zip"; \
    # PocketBase moved from GitHub (releases up to 0.40.x stay there); this URL redirects to the file
    base="https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v${PB_VERSION}"; \
    cd /tmp; \
    wget -q "$base/$zip" "$base/checksums.txt"; \
    grep " $zip\$" checksums.txt | sha256sum -c -; \
    mkdir -p /pb; \
    unzip -q "$zip" pocketbase -d /pb; \
    rm -f "$zip" checksums.txt; \
    apk del unzip; \
    adduser -D -H -u 1000 carmaint; \
    mkdir -p /pb/pb_data; \
    chown carmaint:carmaint /pb/pb_data

COPY pb_migrations /pb/pb_migrations
COPY pb_hooks /pb/pb_hooks
COPY pb_public /pb/pb_public

ENV APP_VERSION=${VERSION}
LABEL org.opencontainers.image.title="CarMaint" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.licenses="AGPL-3.0-only"

USER carmaint
WORKDIR /pb
VOLUME /pb/pb_data
EXPOSE 8090

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8090/api/health > /dev/null || exit 1

# --encryptionEnv: encrypts the server settings when PB_ENCRYPTION_KEY is set
CMD ["/pb/pocketbase", "serve", "--http=0.0.0.0:8090", "--dir=/pb/pb_data", \
     "--publicDir=/pb/pb_public", "--hooksDir=/pb/pb_hooks", "--migrationsDir=/pb/pb_migrations", \
     "--encryptionEnv=PB_ENCRYPTION_KEY", "--automigrate=false"]
