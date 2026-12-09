BIN := reskin
VERSION ?= $(shell git describe --tags --always 2>/dev/null || echo dev)
LDFLAGS := -s -w -X main.version=$(VERSION)

.PHONY: build test install dist clean studio

build:
	go build -ldflags "$(LDFLAGS)" -o bin/$(BIN) ./cmd/reskin

test:
	go vet ./... && go test ./...

install:
	go install -ldflags "$(LDFLAGS)" ./cmd/reskin

# Binaries for every supported platform, in dist/
dist:
	@for p in darwin/arm64 darwin/amd64 linux/amd64 linux/arm64 windows/amd64 windows/arm64; do \
		os=$${p%/*}; arch=$${p#*/}; ext=; [ $$os = windows ] && ext=.exe; \
		echo "$$os/$$arch"; \
		CGO_ENABLED=0 GOOS=$$os GOARCH=$$arch go build -ldflags "$(LDFLAGS)" -o dist/$(BIN)-$$os-$$arch$$ext ./cmd/reskin || exit 1; \
	done

# The theme studio (Next.js) at http://127.0.0.1:4321
studio: build
	cd ui && pnpm install --frozen-lockfile && pnpm dev

clean:
	rm -rf bin dist
