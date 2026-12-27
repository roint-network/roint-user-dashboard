# Changelog

All notable changes to this project are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/) (0.x while ROInt is a research prototype on testnet).
Each release is an annotated tag `vX.Y.Z` with a GitHub Release built from its section below.

## [Unreleased]

### Fixed

- Anchoring now also runs on a timer (every minute, `ROINT_ANCHOR_TICK_MS`), not only after an upload. The last uploads before nodes go quiet, finished dataset days and reward roots no longer wait for the next upload.

## [0.1.0] - first public release

### Added

- Public site in 9 languages: home with the live network summary, explorer (uploads, on-chain commitments, open datasets, reward roots, nodes, smell events), leaderboard, use cases, docs, blog, and guide.
- Contributor app: add a node from the browser (USB flashing and Wi-Fi setup), name smells, record sample sessions, and claim tROINT on Peaq Agung.
- Network server: uploads signed by each node's on-chip P-256 key, Merkle roots anchored on Peaq, and daily open datasets (CSV and Parquet, CC BY 4.0) with their hash on-chain.
- ROInt Open API v1 (`/v1`), implemented to the OpenAPI spec in `roint-network-core`, with free keys and rate limits.
- AI modules with model cards: air anomaly and smell events.
- Node simulator for development and the API contract check in CI.
