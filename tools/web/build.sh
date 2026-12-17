#!/bin/sh
# Empaqueta la web dentro de un .exe de Windows: copia lo necesario a www/ y compila con Go.
set -e
cd "$(dirname "$0")"; R=../..
rm -rf www && mkdir -p www/node_modules/chess.js/dist www/node_modules/stockfish/bin
cp -r $R/src $R/assets www/ && rm -rf www/src/main
cp -r $R/node_modules/chess.js/dist/esm www/node_modules/chess.js/dist/
cp $R/node_modules/stockfish/bin/stockfish-19-lite-single.js $R/node_modules/stockfish/bin/stockfish-19-lite-single.wasm www/node_modules/stockfish/bin/
cp $R/CREDITOS.md www/
VER=$(node -p "require('$R/package.json').version")
go run github.com/josephspurrier/goversioninfo/cmd/goversioninfo@v1.4.1 -64 -icon=icon.ico \
  -company=Younes -product-name="Ajedrez Scratchy SEA" -description="Ajedrez Scratchy SEA en el navegador (servidor local)" \
  -copyright="Younes · Scratchy SEA" -trademark="Scratchy SEA" -original-name="Ajedrez-Scratchy-SEA-navegador.exe" \
  -file-version="$VER.0" -product-version="$VER.0" -ver-major=${VER%%.*} -o resource.syso
GOOS=windows GOARCH=amd64 go build -trimpath -o "$R/dist/Ajedrez-Scratchy-SEA-$VER-navegador.exe" .
echo "ok: dist/Ajedrez-Scratchy-SEA-$VER-navegador.exe"
