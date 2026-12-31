# ShardScope

![Engine](https://img.shields.io/badge/JavaScript-Browser-126459) · [Run from a terminal](#run-from-a-terminal) · [Animated walkthrough](#local-walkthrough)

Compare consistent hashing and modulo placement when a cluster gains or loses a server.

![ShardScope showing 2,158 keys moving to server five, a ring of 160 virtual nodes and per-server loads](./preview.png)

**[Download app ZIP](https://github.com/bini804/ShardScope/archive/refs/heads/main.zip)** · [Full-size preview](./preview.png) · [Tests](./test.cjs)

Extract the ZIP and open `index.html` in a modern browser. No installation or server required.

## Try it

1. Start with four servers, 10,000 keys and 32 virtual nodes per server. Add a server. The ring moves 2,158 keys, while modulo moves 8,001.
2. Trace `item-3`. Its ring owner changes from S2 to S5. The black dot marks its position.
3. Change the number of virtual nodes to 1. Compare peak load divided by mean load. A value of 1 means the keys are perfectly balanced.
4. Remove the last server instead. Expand the sample table or export JSON to examine individual assignments.

## How placement works

A deterministic 32-bit routing function maps each key and each server token onto the same circle. A binary search finds the first clockwise token, wrapping to the beginning if necessary. When one server joins, the old tokens stay in place. Only keys now owned by the new server move. The baseline divides the same key hash by the number of servers and uses the remainder as its server index.

For K keys and T tokens, sorting costs O(T log T) and routing costs O(K log T). Memory is O(T) plus load counters and 50 example rows. The simulation uses equal-weight servers, one owner per key, and synthetic keys starting at item-0. No network traffic or data transfer is performed. The routing function is for placement only.

## Development

Run `node --test test.cjs` with Node.js 20+. Tests cover ring boundaries, token stability, conservation of load and minimal movement for both joins and departures. The core is in `engine.js`. The controls, SVG ring and JSON export are in `app.js`.

## Local walkthrough

![Animated walkthrough of ShardScope showing migration counts with synthetic data](./tour.gif)

[Open the second screenshot](./example.png)

### Run from a terminal

Use Git and Python 3.10 or newer. Python serves the static files on your computer. The calculations run in your browser. On Windows you can replace `python` with `py`.

```sh
git clone https://github.com/bini804/ShardScope.git
cd ShardScope
python -m http.server 8180 --bind 127.0.0.1
```

Visit [localhost on port 8180](http://127.0.0.1:8180/). Stop the server with Ctrl+C. With Node.js 20 or newer, run the tests from the same folder.

```sh
node --test test.cjs
```

### Architecture

```mermaid
flowchart LR
    A["Key population"] --> B["Ring and modulo assignment"]
    B --> C["Migration counts"]
```

