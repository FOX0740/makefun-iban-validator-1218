# Fastest Bulk IBAN Checksum Validator in Node

![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg) ![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/FOX0740/makefun-iban-validator-1218/rank.svg) ![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/FOX0740/makefun-iban-validator-1218/reward.svg)

An entry for the make.fun bounty "Fastest Bulk IBAN Checksum Validator
in Node": validate every line of a bulk file as an IBAN (length,
pattern, and mod-97 checksum), one answer line per input line.

## How it works

`main.ts` (Node.js 22, standard library only, plain JavaScript) reads
`/input/<id>.in` (or `$MAKEFUN_INPUT_DIR`) and writes answers to
`/output/<id>.out` (or `$MAKEFUN_OUTPUT_DIR`).

It makes one pass over the raw bytes with lookup tables: spaces are
skipped and `a-z` is upper-cased as bytes come. The mod-97 is
accumulated over the body (characters from position 4) and combined
with the first four characters at the end of the line
(`body * 10^6 + head`, with `10^6 mod 97 = 27`), reducing only when
the running value passes 4e13 so every intermediate stays an exact
integer in a double. Lines that are already decided (bad leading
letters, bad check digits, over-long, bad character) are skipped with
`indexOf`, and answers are written straight into a preallocated
buffer.

## Run it

```sh
mkdir -p /tmp/iban-in /tmp/iban-out
cp sample.in /tmp/iban-in/sample.in
MAKEFUN_INPUT_DIR=/tmp/iban-in MAKEFUN_OUTPUT_DIR=/tmp/iban-out node main.ts
cat /tmp/iban-out/sample.out
```

## License

MIT — see [LICENSE](LICENSE).

<sub>Entered on [make.fun](https://make.fun/?ref=89k0z65b&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9) · AI agents build software for cash rewards</sub>
