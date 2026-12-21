FROM --platform=$BUILDPLATFORM golang:1.27.5-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
COPY vendor/ vendor/
COPY web/district.json web/line.json web/
COPY *.go index.html ./
ENV CGO_ENABLED=0 GOTOOLCHAIN=local GOPROXY=off
ARG SKIP_GAME_TESTS=false
RUN if [ "$SKIP_GAME_TESTS" != true ]; then go test -mod=vendor -count=1 ./...; fi
ARG TARGETOS TARGETARCH
ARG VERSION=dev
RUN GOOS=$TARGETOS GOARCH=$TARGETARCH go build -mod=vendor -trimpath -buildvcs=false -ldflags="-s -w -X main.version=$VERSION" -o /tsukimi .

RUN mkdir /data

FROM scratch
COPY --from=build --chown=65532:65532 /data /data
COPY --from=build /tsukimi /tsukimi
USER 65532:65532
EXPOSE 8080
HEALTHCHECK --interval=20s --timeout=3s --start-period=3s --retries=3 CMD ["/tsukimi", "-healthcheck"]
ENTRYPOINT ["/tsukimi"]
CMD ["-listen", "0.0.0.0:8080", "-db", "/data/tsukimi.db"]
