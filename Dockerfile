FROM --platform=$BUILDPLATFORM golang:1.27.5-alpine AS build
WORKDIR /src
COPY go.mod go.sum LICENSE ASSETS_LICENSE.md ./
COPY vendor/ vendor/
COPY web/district.json web/line.json web/
COPY *.go index.html ./
ENV CGO_ENABLED=0 GOTOOLCHAIN=local GOPROXY=off
ARG SKIP_GAME_TESTS=false
RUN if [ "$SKIP_GAME_TESTS" != true ]; then go test -mod=vendor -count=1 ./...; fi
ARG TARGETOS TARGETARCH
ARG VERSION=dev
ARG SOURCE_URL
RUN GOOS=$TARGETOS GOARCH=$TARGETARCH go build -mod=vendor -trimpath -buildvcs=false -ldflags="-s -w -X main.version=$VERSION -X main.releaseSourceURL=$SOURCE_URL" -o /tsukimi .

RUN mkdir /data /licenses \
    && cp LICENSE ASSETS_LICENSE.md /licenses/ \
    && cp "$(go env GOROOT)/LICENSE" /licenses/Go-LICENSE \
    && find vendor -type f \( -name 'LICENSE*' -o -name 'NOTICE*' -o -name PATENTS \) | while IFS= read -r file; do \
      mkdir -p "/licenses/${file%/*}" && cp "$file" "/licenses/$file" || exit 1; \
    done

FROM scratch
COPY --from=build --chown=65532:65532 /data /data
COPY --from=build /tsukimi /tsukimi
COPY --from=build /licenses /licenses
USER 65532:65532
EXPOSE 8080
HEALTHCHECK --interval=20s --timeout=3s --start-period=3s --retries=3 CMD ["/tsukimi", "-healthcheck"]
ENTRYPOINT ["/tsukimi"]
CMD ["-listen", "0.0.0.0:8080", "-db", "/data/tsukimi.db"]
